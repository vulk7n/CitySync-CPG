# AI Development Cheatsheet

This file documents the correct models, APIs, and modules to use for AI development in this project. This is to be treated as the source of truth to prevent reliance on outdated information.

## Models

- **Chat**: Use `gemini-2.5-flash`. Do NOT use `gemini-pro` or `gemini-2.5-flash` due to rate limits in the free tier.

## Node Appwrite SDK

- **InputFile**: The `InputFile` class is NOT exported from the root `node-appwrite` module in modern versions. It is also not necessary for buffer uploads.
  - To upload a file from a buffer, pass the buffer **directly** to `storage.createFile()`. Do not wrap it in `InputFile`.

## Genkit v1.x API

- **Streaming**: To get a stream and a final response, use the `ai.generateStream()` method.
  - **Syntax**: `const { stream, response } = ai.generateStream(...)` (Note: `await` is often not needed on this line itself if you process the stream immediately).
  - **Iteration**: `for await (const chunk of stream) { ... }`
  - **Final Response**: `await response`

- **Do NOT use**:
  - `result.stream()`
  - `await result.text()`
  - These are outdated, pre-1.0 patterns.

## Vercel AI SDK + Google Generative AI (for Chat Route)

For client-facing chat with tool-calling, bypassing Genkit and using the Vercel AI SDK directly with `@google/generative-ai` is the required pattern.

### Key Concepts:

1.  **Initialization**:
    ```javascript
    import { GoogleGenerativeAI } from '@google/generative-ai';
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
    ```

2.  **Tool Definition**: Tools are plain JavaScript objects, not defined with a special function.
    ```javascript
    export const myTool = {
      name: 'my_tool_name',
      description: 'A clear description for the model.',
      schema: z.object({ /* Zod schema for arguments */ }),
      async execute(args) {
        // ... tool logic
        return { result: '...' };
      }
    };
    ```

3.  **API Route (`route.ts`)**:
    -   Manually build the prompt structure for the Google API.
    -   Use `model.generateContentStream()` to start the generation.
    -   Use `GoogleGenerativeAIStream` from the `ai` package to handle the streaming response.
    -   Implement the `tool_call` handler within the `GoogleGenerativeAIStream` options to execute your tool functions.
    -   Return a `StreamingTextResponse`.

## Appwrite File Upload Documentation

### Upload and download
You can upload and download files both programmatically using SDKs or through the Appwrite Console.

### Create file
After you create a bucket or have navigated to bucket details, you can access the Files tab so you can upload, view, delete and update files in the bucket using the Appwrite project's dashboard. You can also perform all those operations from Appwrite's client SDK, server SDKs, and REST APIs as long as you have the proper permission.

When you are in the Files tab, you can click Add File and select a file to upload. If the bucket is configured to accept the file type and size you are uploading, your file will be uploaded, and you will see the file in the list of files.

You can also upload files programmatically using our SDKs:

```javascript
import { Client, Storage, ID } from "appwrite";

const client = new Client()
    .setEndpoint('https://<REGION>.cloud.appwrite.io/v1')
    .setProject('<PROJECT_ID>');

const storage = new Storage(client);

const promise = storage.createFile({
    bucketId: '<BUCKET_ID>',
    fileId: ID.unique(),
    file: document.getElementById('uploader').files[0]
});

promise.then(function (response) {
    console.log(response); // Success
}, function (error) {
    console.log(error); // Failure
});
```

### Large files
When you are trying to upload any files above 5MB, you will need to upload them in chunks for better reliability and performance. If you're using an Appwrite SDK, this is handled automatically. If you're not using an SDK, you can learn more about REST API file handling.

### InputFile
Every language and platform handles file inputs differently. This section rows the expected input type of each SDK. Where applicable, Appwrite provides an InputFile class to accept multiple file sources, like paths, buffers, or plain text.

#### Client SDKs
**Web, Flutter, Android, Apple, React Native**

The Appwrite Web SDK expects a `File` object for file creation. This is most commonly associated with DOM file inputs.

For example, for the input tag `<input type="file" id="uploader">`, you would call create file like this:

```javascript
const promise = storage.createFile({
    bucketId: '<BUCKET_ID>',
    fileId: ID.unique(),
    file: document.getElementById('uploader').files[0]
});
```

#### Server SDKs
**Node.js, PHP, Python, Ruby, Deno, Dart, Kotlin**

In browser environments, you can use the File object directly. For Node.js environments, import the `InputFile` class from `'node-appwrite/file'`.

When using `InputFile`, the following methods are available:

| Method                                     | Description                                                    |
| ------------------------------------------ | -------------------------------------------------------------- |
| `InputFile.fromPath(filePath, filename)`   | Used to upload files from a provided path.                     |
| `InputFile.fromBuffer(buffer, filename)`   | Used to upload files from a `Buffer` or `Blob` object.         |
| `InputFile.fromPlainText(content, filename)`| Used to upload files in plain text. Expects a string encoded in UTF-8. |

### Get file
To get a metadata about a file, use the `getFile` method.

```javascript
import { Client, Storage } from "appwrite";

const client = new Client();
const storage = new Storage(client);
client
    .setEndpoint('https://<REGION>.cloud.appwrite.io/v1') // Your API Endpoint
    .setProject('<PROJECT_ID>') // Your project ID
;
const promise = storage.getFile({
    bucketId: '<BUCKET_ID>',
    fileId: '<FILE_ID>'
});
promise.then(function (response) {
    console.log(response); // Success
}, function (error) {
    console.log(error); // Failure
});
```

### Download file
To download a file, use the `getFileDownload` method.

```javascript
import { Client, Storage } from "appwrite";

const client = new Client();
const storage = new Storage(client);
client
    .setEndpoint('https://<REGION>.cloud.appwrite.io/v1') // Your API Endpoint
    .setProject('<PROJECT_ID>') // Your project ID
;
const result = storage.getFileDownload({
    bucketId: '<BUCKET_ID>',
    fileId: '<FILE_ID>'
});
console.log(result); // Resource URL
```

### Get File Preview
To get a file preview image , use the `getFilePreview` method.

```javascript
import { Client, Storage } from "appwrite";

const client = new Client();
const storage = new Storage(client);
client
    .setEndpoint('https://<REGION>.cloud.appwrite.io/v1') // Your API Endpoint
    .setProject('<PROJECT_ID>') // Your project ID
;
const result = storage.getFilePreview({
    bucketId: '<BUCKET_ID>',
    fileId: '<FILE_ID>'
});
console.log(result); // Resource URL
```

### View File
To view a file, use the `getFileView` method.

```javascript
import { Client, Storage } from "appwrite";

const client = new Client();
const storage = new Storage(client);
client
    .setEndpoint('https://<REGION>.cloud.appwrite.io/v1') // Your API Endpoint
    .setProject('<PROJECT_ID>') // Your project ID
;
const result = storage.getFileView({
    bucketId: '<BUCKET_ID>',
    fileId: '<FILE_ID>'
});
console.log(result); // Resource URL
```
```
