
import {Message, CoreMessage, ToolCallPart, ToolResultPart} from 'ai';
import {Part} from 'genkit';

/**
 * Converts messages from the Vercel AI SDK format to the Genkit CoreMessage format.
 * @param messages An array of messages in the Vercel AI SDK format.
 * @returns An array of messages in the Genkit CoreMessage format.
 */
export function toCoreMessages(messages: Message[]): CoreMessage[] {
  return messages
    .map(m => {
      const content: Part[] = [];

      // Handle string content (common for assistant and user roles)
      if (typeof m.content === 'string') {
        content.push({text: m.content});
      }
      // Handle array content (for multipart messages, e.g., text + image)
      else if (Array.isArray(m.content)) {
        for (const part of m.content) {
          if (part.type === 'text') {
            content.push({text: part.text});
          } else if (part.type === 'image_url') {
            const url =
              typeof part.image_url === 'string'
                ? part.image_url
                : part.image_url.url;
            content.push({media: {url}});
          }
        }
      }

      // Handle tool calls initiated by the model
      if (m.tool_calls) {
        const toolCalls = Array.isArray(m.tool_calls)
          ? m.tool_calls
          : [m.tool_calls];
        toolCalls.forEach((tc: ToolCallPart) => {
          content.push({
            toolRequest: {
              name: tc.toolName,
              input: tc.args,
              toolCallId: tc.toolCallId,
            },
          });
        });
      }

      // Handle results from tool calls executed by the client
      if (m.role === 'tool') {
        // Vercel AI SDK may stringify the content.
        const toolContent =
          typeof m.content === 'string'
            ? JSON.parse(m.content)
            : m.content;

        const toolResults = Array.isArray(toolContent)
          ? toolContent
          : [toolContent];

        toolResults.forEach((tr: ToolResultPart) => {
          content.push({
            toolResponse: {
              name: tr.toolName,
              output: tr.result,
              toolCallId: tr.toolCallId,
            },
          });
        });
      }

      // Filter out messages that might have ended up with no content
      if (content.length === 0) {
        return null;
      }

      return {
        role: m.role === 'assistant' ? 'model' : m.role,
        content,
        ...(m.attribution && { attribution: m.attribution })
      };
    })
    .filter((m): m is CoreMessage => m !== null);
}
