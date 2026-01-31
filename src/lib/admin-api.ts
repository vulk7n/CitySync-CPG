'use client';

import { account } from '@/lib/appwrite';

/**
 * Make authenticated admin API requests with automatic user ID injection
 */
export async function adminFetch(url: string, options: RequestInit = {}): Promise<Response> {
  try {
    // Get current user ID
    const user = await account.get();
    const userId = user.$id;
    
    // Merge headers with user ID
    const headers = {
      'Content-Type': 'application/json',
      'x-user-id': userId,
      ...options.headers,
    };
    
    // Make the request
    return fetch(url, {
      credentials: 'include',
      ...options,
      headers,
    });
  } catch (error) {
    console.error('Failed to get user for admin API request:', error);
    throw new Error('Authentication required for admin API');
  }
}

/**
 * Convenience function for GET requests
 */
export async function adminGet(url: string): Promise<Response> {
  return adminFetch(url, { method: 'GET' });
}

/**
 * Convenience function for POST requests
 */
export async function adminPost(url: string, body?: any): Promise<Response> {
  return adminFetch(url, {
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Convenience function for PUT requests
 */
export async function adminPut(url: string, body?: any): Promise<Response> {
  return adminFetch(url, {
    method: 'PUT',
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Convenience function for DELETE requests
 */
export async function adminDelete(url: string): Promise<Response> {
  return adminFetch(url, { method: 'DELETE' });
}