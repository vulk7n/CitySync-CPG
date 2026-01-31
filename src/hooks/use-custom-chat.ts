import { useState, useCallback, useRef } from 'react';

export type Message = {
    id: string;
    role: 'user' | 'assistant' | 'system' | 'data';
    content: string;
    parts?: any[];
    data?: any;
};

export function useCustomChat({ api, onError }: { api: string, onError?: (err: Error) => void }) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<Error | undefined>(undefined);

    // Generate simple ID
    const generateId = () => Math.random().toString(36).substring(7);

    const append = useCallback(async (message: Omit<Message, 'id'>) => {
        setIsLoading(true);
        setError(undefined);

        const userMsg: Message = { id: generateId(), ...message, parts: [{ type: 'text', text: message.content }] };

        // Optimistic update
        const newMessages = [...messages, userMsg];
        setMessages(newMessages);

        try {
            const response = await fetch(api, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: newMessages }),
            });

            if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
            if (!response.body) throw new Error('No response body');

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            // Create placeholder for assistant message
            const assistantId = generateId();
            const assistantMsg: Message = {
                id: assistantId,
                role: 'assistant',
                content: '',
                parts: []
            };

            setMessages(prev => [...prev, assistantMsg]);

            let buffer = '';
            let currentAssistantMsg = { ...assistantMsg };

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || ''; // Keep incomplete line

                for (const line of lines) {
                    if (!line) continue;

                    // Simple parser for Vercel AI Stream Protocol
                    // 0: "text_content"
                    // 9: "tool_call_json"
                    // d: "data_json" (?) - sometimes

                    const colonIndex = line.indexOf(':');
                    if (colonIndex === -1) continue;

                    const type = line.slice(0, colonIndex);
                    const contentRaw = line.slice(colonIndex + 1);

                    try {
                        let content: any = contentRaw;
                        // Protocol often wraps content in quotes if it's text? 
                        // Actually, 0:"Hello" -> content is "Hello" (JSON string)

                        if (type === '0') {
                            // Text Part
                            const text = JSON.parse(contentRaw);

                            // Append to text content
                            currentAssistantMsg.content += text;

                            // Append key text part or update last text part?
                            // Simple strategy: Update the last part if it is text, or push new
                            const lastPart = currentAssistantMsg.parts![currentAssistantMsg.parts!.length - 1];
                            if (lastPart && lastPart.type === 'text') {
                                lastPart.text += text;
                            } else {
                                currentAssistantMsg.parts!.push({ type: 'text', text });
                            }
                        } else if (type === '9') {
                            // Tool Call (StreamDataToolCall)
                            const toolCall = JSON.parse(contentRaw);
                            // { toolCallId, toolName, args }

                            // Add incomplete tool call or complete?
                            // Usually '9' sends the *full* tool call info in v6 protocol?
                            // Or it's a delta?
                            // SDK v6 'toDataStreamResponse' emits '9' for tool calls.

                            currentAssistantMsg.parts!.push({
                                type: 'tool-invocation',
                                toolInvocation: {
                                    type: 'tool-call',
                                    toolCallId: toolCall.toolCallId,
                                    toolName: toolCall.toolName,
                                    args: toolCall.args,
                                    state: 'call'
                                }
                            });
                        }
                        // Handle tool results? usually client sends them back?
                        // If server executes tool, it sends result part? 'a'?

                        setMessages(prev => {
                            const others = prev.slice(0, -1);
                            // Merge updates carefully?
                            // Actually, just replacing the last message with our local object is safest for now
                            return [...others, { ...currentAssistantMsg }];
                        });

                    } catch (e) {
                        console.warn('Parse error for line:', line, e);
                    }
                }
            }

        } catch (err: any) {
            console.error('Chat error:', err);
            setError(err);
            if (onError) onError(err);
        } finally {
            setIsLoading(false);
        }

    }, [api, messages, onError]);

    // Mock handleSubmit for compatibility if needed, but append is better
    const handleSubmit = () => { console.warn('handleSubmit not implemented in custom hook'); };

    return {
        messages,
        append,
        isLoading,
        error,
        handleSubmit,
        setInput: () => { }, // placeholder
        input: ''
    };
}
