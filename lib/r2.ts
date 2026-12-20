import "server-only";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
/** Cloudflare R2 (S3 compatible). All four values are SERVER-ONLY secrets. */
const cfg = () => ({ account: process.env.R2_ACCOUNT_ID || "", id: process.env.R2_ACCESS_KEY_ID || "", secret: process.env.R2_SECRET_ACCESS_KEY || "", bucket: process.env.R2_BUCKET || "" });
export const r2Configured = (): boolean => { const c = cfg(); return Boolean(c.account && c.id && c.secret && c.bucket); };
/** A short-lived URL the browser PUTs the file to. The key and content type are fixed by the server. */
export async function presignUpload(key: string, contentType: string, size: number): Promise<string> {
  const c = cfg();
  const s3 = new S3Client({ region: "auto", endpoint: `https://${c.account}.r2.cloudflarestorage.com`, credentials: { accessKeyId: c.id, secretAccessKey: c.secret }, requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED" });
  return getSignedUrl(s3, new PutObjectCommand({ Bucket: c.bucket, Key: key, ContentType: contentType, ContentLength: size }), { expiresIn: 600 });
}
