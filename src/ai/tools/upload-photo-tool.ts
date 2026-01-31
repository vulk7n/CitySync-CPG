
import { z } from 'zod';
import { storage as server_storage, ID, Permission, Role } from '@/lib/appwrite-server';

// Zod schema for runtime validation
export const uploadPhotoSchema = z.object({
    photoDataUri: z.string().describe("The photo to upload, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
});

// Tool definition with simplified JSON schema for the Google API
export const uploadPhotoFromDataUriTool = {
    name: 'uploadPhotoFromDataUri',
    description: 'Uploads a photo from a data URI and returns the public URL.',
    parameters: {
        type: 'object',
        properties: {
            photoDataUri: { type: 'string', description: "The photo to upload, as a data URI." },
        },
        required: ['photoDataUri'],
    },
    async execute(args: z.infer<typeof uploadPhotoSchema>) {
        console.log('[upload-photo-tool] Starting photo upload...');
        try {
            const TICKET_PHOTOS_BUCKET_ID = 'ticket-photos';

            // 1. Convert data URI to a Buffer and get file info
            const response = await fetch(args.photoDataUri);
            const blob = await response.blob();
            const buffer = Buffer.from(await blob.arrayBuffer());
            const extension = blob.type.split('/')[1] || 'jpg';
            const fileId = ID.unique();
            const fileName = `chat-upload-${fileId}.${extension}`;

            const file = await server_storage.createFile(
                TICKET_PHOTOS_BUCKET_ID,
                fileId,
                buffer, // The buffer
                [
                  Permission.read(Role.any()), // Allow anyone to read for now
                  Permission.update(Role.team('admin')),
                  Permission.delete(Role.team('admin')),
                ],
                fileName // The filename
            );

            const photoUrl = server_storage.getFileView(TICKET_PHOTOS_BUCKET_ID, file.$id).toString();
            console.log(`[upload-photo-tool] Upload complete. URL: ${photoUrl}`);

            return { photoUrl };

        } catch (error) {
            console.error('[upload-photo-tool] Error during upload:', error);
            return { error: 'Failed to upload photo.' };
        }
    },
};
