import { clerkClient, getAuth } from "@clerk/express";
import {
  GetMyDirectoryProfileResponse,
  GetMyResumeUrlResponse,
  ListDirectoryProfilesResponse,
  SaveMyDirectoryProfileBody,
  SaveMyDirectoryProfileResponse,
} from "@workspace/api-zod";
import { db, directoryProfilesTable } from "@workspace/db";
import { asc, eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  createResumeDownloadUrl,
  isOwnedResumePath,
} from "../lib/objectStorage";

const router: IRouter = Router();
const SJSU_EMAIL_PATTERN = /^[a-z0-9._%+-]+@sjsu\.edu$/i;

function isHttpLink(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function getAuthenticatedSjsuEmail(
  userId: string,
): Promise<string | null> {
  const user = await clerkClient.users.getUser(userId);
  const primaryEmail = user.primaryEmailAddress;
  if (
    !primaryEmail ||
    primaryEmail.verification?.status !== "verified"
  ) {
    return null;
  }

  const email = primaryEmail.emailAddress.trim().toLowerCase();
  return SJSU_EMAIL_PATTERN.test(email) ? email : null;
}

router.get("/profiles", async (_req, res): Promise<void> => {
  const profiles = await db
    .select({
      id: directoryProfilesTable.id,
      firstName: directoryProfilesTable.firstName,
      middleName: directoryProfilesTable.middleName,
      lastName: directoryProfilesTable.lastName,
      college: directoryProfilesTable.college,
      major: directoryProfilesTable.major,
      interests: directoryProfilesTable.interests,
      externalLinks: directoryProfilesTable.externalLinks,
    })
    .from(directoryProfilesTable)
    .orderBy(
      asc(directoryProfilesTable.lastName),
      asc(directoryProfilesTable.firstName),
    );

  res.json(ListDirectoryProfilesResponse.parse(profiles));
});

router.get("/profiles/me", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const [profile] = await db
    .select({
      id: directoryProfilesTable.id,
      firstName: directoryProfilesTable.firstName,
      middleName: directoryProfilesTable.middleName,
      lastName: directoryProfilesTable.lastName,
      email: directoryProfilesTable.email,
      college: directoryProfilesTable.college,
      major: directoryProfilesTable.major,
      interests: directoryProfilesTable.interests,
      externalLinks: directoryProfilesTable.externalLinks,
      resumeFileName: directoryProfilesTable.resumeFileName,
    })
    .from(directoryProfilesTable)
    .where(eq(directoryProfilesTable.clerkUserId, userId))
    .limit(1);

  if (!profile) {
    res.status(404).json({ error: "No directory profile exists for this account." });
    return;
  }

  res.json(GetMyDirectoryProfileResponse.parse(profile));
});

router.post("/profiles/me", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const parsed = SaveMyDirectoryProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Review the required profile fields." });
    return;
  }

  const input = parsed.data;
  const firstName = input.firstName.trim();
  const middleName = input.middleName?.trim() || null;
  const lastName = input.lastName.trim();
  const college = input.college.trim();
  const major = input.major.trim();
  const interests = input.interests.map((interest) => interest.trim());
  const externalLinks = input.externalLinks ?? [];

  if (!firstName || !lastName || !college || !major) {
    res.status(400).json({ error: "Required profile fields cannot be blank." });
    return;
  }
  if (
    interests.length < 3 ||
    interests.length > 5 ||
    interests.some((interest) => !interest || interest.length > 80) ||
    new Set(interests.map((interest) => interest.toLowerCase())).size !== interests.length
  ) {
    res.status(400).json({
      error: "Enter 3 to 5 unique interests, up to 80 characters each.",
    });
    return;
  }
  if (externalLinks.length > 3 || externalLinks.some((link) => !isHttpLink(link))) {
    res.status(400).json({
      error: "Use up to three valid HTTP or HTTPS external links.",
    });
    return;
  }

  const hasResumePath = Boolean(input.resumeObjectPath);
  const hasResumeName = Boolean(input.resumeFileName);
  if (hasResumePath !== hasResumeName) {
    res.status(400).json({ error: "Resume file details are incomplete." });
    return;
  }
  if (
    input.resumeObjectPath &&
    !isOwnedResumePath(input.resumeObjectPath, userId)
  ) {
    res.status(400).json({ error: "The resume upload is not valid for this account." });
    return;
  }
  if (
    input.resumeFileName &&
    ![".pdf", ".docx"].includes(
      input.resumeFileName.slice(input.resumeFileName.lastIndexOf(".")).toLowerCase(),
    )
  ) {
    res.status(400).json({ error: "Resume must be a PDF or DOCX file." });
    return;
  }

  let email: string | null;
  try {
    email = await getAuthenticatedSjsuEmail(userId);
  } catch (error) {
    req.log.error({ err: error }, "Could not verify the profile email");
    res.status(503).json({ error: "Could not verify your SJSU email right now." });
    return;
  }
  if (!email) {
    res.status(403).json({
      error: "A verified @sjsu.edu email is required to join the directory.",
    });
    return;
  }

  const [existing] = await db
    .select({
      resumeObjectPath: directoryProfilesTable.resumeObjectPath,
      resumeFileName: directoryProfilesTable.resumeFileName,
    })
    .from(directoryProfilesTable)
    .where(eq(directoryProfilesTable.clerkUserId, userId))
    .limit(1);
  const resumeObjectPath =
    input.resumeObjectPath ?? existing?.resumeObjectPath ?? null;
  const resumeFileName =
    input.resumeFileName ?? existing?.resumeFileName ?? null;

  try {
    const [profile] = await db
      .insert(directoryProfilesTable)
      .values({
        clerkUserId: userId,
        firstName,
        middleName,
        lastName,
        email,
        college,
        major,
        interests,
        externalLinks,
        resumeObjectPath,
        resumeFileName,
      })
      .onConflictDoUpdate({
        target: directoryProfilesTable.clerkUserId,
        set: {
          firstName,
          middleName,
          lastName,
          email,
          college,
          major,
          interests,
          externalLinks,
          resumeObjectPath,
          resumeFileName,
          updatedAt: new Date(),
        },
      })
      .returning({
        id: directoryProfilesTable.id,
        firstName: directoryProfilesTable.firstName,
        middleName: directoryProfilesTable.middleName,
        lastName: directoryProfilesTable.lastName,
        college: directoryProfilesTable.college,
        major: directoryProfilesTable.major,
        interests: directoryProfilesTable.interests,
        externalLinks: directoryProfilesTable.externalLinks,
      });

    res.json(SaveMyDirectoryProfileResponse.parse(profile));
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23505"
    ) {
      res.status(409).json({
        error: "This SJSU email is already linked to another account.",
      });
      return;
    }
    throw error;
  }
});

router.get("/profiles/me/resume-url", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const [profile] = await db
    .select({
      resumeObjectPath: directoryProfilesTable.resumeObjectPath,
    })
    .from(directoryProfilesTable)
    .where(eq(directoryProfilesTable.clerkUserId, userId))
    .limit(1);
  if (!profile?.resumeObjectPath) {
    res.status(404).json({ error: "No resume is attached to this profile." });
    return;
  }

  try {
    const url = await createResumeDownloadUrl(profile.resumeObjectPath, userId);
    res.setHeader("Cache-Control", "no-store");
    res.json(GetMyResumeUrlResponse.parse({ url }));
  } catch (error) {
    req.log.error({ err: error }, "Could not create resume download URL");
    res.status(500).json({ error: "Could not prepare the resume download." });
  }
});

export default router;
