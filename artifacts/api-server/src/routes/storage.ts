import { basename, extname } from "node:path";
import { getAuth } from "@clerk/express";
import { RequestResumeUploadUrlBody, RequestResumeUploadUrlResponse } from "@workspace/api-zod";
import { Router, type IRouter } from "express";
import { createResumeUploadUrl } from "../lib/objectStorage";

const router: IRouter = Router();
const MAX_RESUME_BYTES = 10 * 1024 * 1024;
const RESUME_CONTENT_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

router.post("/storage/uploads/request-url", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const parsed = RequestResumeUploadUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid resume file metadata." });
    return;
  }

  const name = basename(parsed.data.name).trim();
  const extension = extname(name).toLowerCase();
  const contentType = RESUME_CONTENT_TYPES[extension];
  if (
    !name ||
    !contentType ||
    parsed.data.size > MAX_RESUME_BYTES
  ) {
    res.status(400).json({
      error: "Choose a PDF or DOCX resume no larger than 10 MB.",
    });
    return;
  }

  try {
    const upload = await createResumeUploadUrl(userId);
    res.json(
      RequestResumeUploadUrlResponse.parse({
        ...upload,
        contentType,
      }),
    );
  } catch (error) {
    req.log.error({ err: error }, "Could not create resume upload URL");
    res.status(500).json({ error: "Could not prepare the resume upload." });
  }
});

export default router;
