
import { Client, Databases, Storage, Users, ID, Permission, Role } from "node-appwrite";

const endpoint = process.env.APPWRITE_ENDPOINT!;
const projectId = process.env.APPWRITE_PROJECT_ID!;
const apiKey = process.env.APPWRITE_API_KEY!;

// This file is now primarily for tools or other server-side logic
// that doesn't run inside a Next.js Server Action, as those were
// having trouble with env variables.

let client: Client;
let databases: Databases;
let storage: Storage;
let users: Users;

if (endpoint && projectId && apiKey) {
    client = new Client();
    client
        .setEndpoint(endpoint)
        .setProject(projectId)
        .setKey(apiKey);

    databases = new Databases(client);
    storage = new Storage(client);
    users = new Users(client);
} else {
    console.warn("Appwrite server-side client not fully configured. Some features may not work.");
    // Assign dummy objects to prevent crashes if imported elsewhere
    client = {} as Client;
    databases = {} as Databases;
    storage = {} as Storage;
    users = {} as Users;
}


export { client, databases, storage, users, ID, Permission, Role };
