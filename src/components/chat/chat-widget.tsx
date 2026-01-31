"use client";

import { useState, useRef, useEffect, FormEvent, ChangeEvent } from "react";
import { useChat } from '@ai-sdk/react';
import { UIMessage, DefaultChatTransport } from 'ai';
import { Bot, Send, X, Loader2, Paperclip, Check } from "lucide-react";
import ReactMarkdown from "react-markdown";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter
} from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { account, storage } from "@/lib/appwrite";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Models } from "appwrite";

type UserSession = {
  $id: string;
  name: string;
  email: string;
  prefs: Models.Preferences & { avatarId?: string, pincode?: string };
};

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);
  const [user, setUser] = useState<UserSession | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isUserLoading, setIsUserLoading] = useState(true);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [input, setInput] = useState('');

  // Track if we've sent location for a specific message request ID
  const [locationSentForMessageId, setLocationSentForMessageId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Use official AI SDK v6 useChat hook with custom transport for API endpoint
  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
    onError: (err: Error) => {
      console.error("ChatWidget Error:", err);
      toast({
        title: "Chat Error",
        description: err.message || "Failed to send message.",
        variant: "destructive"
      })
    },
  });

  // Derive isLoading from status for compatibility
  const isLoading = status === 'streaming' || status === 'submitted';

  // Mount check for client-side rendering
  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Fetch User
  useEffect(() => {
    const fetchUser = async () => {
      setIsUserLoading(true);
      try {
        const currentUser = await account.get();
        setUser(currentUser as UserSession);

        // Load Avatar
        if ((currentUser.prefs as any)?.avatarId) {
          // Simplified avatar check logic
          const userPrefs = currentUser.prefs as unknown as { avatarId: string };
          const url = storage.getFilePreview('user-avatars', userPrefs.avatarId);
          setAvatarUrl(url.toString());
        }
      } catch (e) {
        setUser(null);
      } finally {
        setIsUserLoading(false);
      }
    };
    if (isOpen) {
      fetchUser();
    }
  }, [isOpen]);

  // Auto-scroll
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Geolocation Logic
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (isLoading || !lastMessage || lastMessage.role !== 'assistant') return;
    if (lastMessage.id === locationSentForMessageId) return;

    // Extract text content safely from parts
    let textContent = '';
    if (lastMessage.parts) {
      textContent = lastMessage.parts
        .filter((p: any) => p.type === 'text')
        .map((p: any) => p.text)
        .join(' ');
    }

    const asksForLocation = /share.*(location|address)|provide.*(location|address)|send.*(location|address)/i.test(textContent);

    if (asksForLocation) {
      setLocationSentForMessageId(lastMessage.id);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          sendMessage({
            text: `My location: Lat ${latitude.toFixed(5)}, Long ${longitude.toFixed(5)}.`
          });
          toast({ title: "Location Shared", description: "Sent to assistant." });
        },
        () => {
          toast({ title: "Location Error", description: "Could not retrieve location.", variant: "destructive" });
        }
      )
    }
  }, [messages, isLoading, sendMessage, locationSentForMessageId]);


  // Handlers
  const handleInputChange = (e: ChangeEvent<HTMLTextAreaElement>) => setInput(e.target.value);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (evt) => setImagePreview(evt.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isUserLoading || !user) {
      toast({ title: "Login Required", description: "Please log in to chat." });
      return;
    }
    if (!input.trim() && !imageFile) return;

    // Use the new sendMessage API from AI SDK v6
    if (isLoading) return;

    // Build files array if there's an image - use FileUIPart format
    const files = imagePreview ? [{
      type: 'file' as const,
      mediaType: imageFile?.type || 'image/jpeg',
      url: imagePreview, // Data URL format: data:image/...;base64,...
    }] : undefined;

    // Send message with text and optional image
    const messageText = input.trim() || (imagePreview ? "Please analyze this image for any civic issues." : "");
    sendMessage({
      text: messageText,
      files: files
    });

    setInput('');
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (!hasMounted) return null;

  if (!isOpen) {
    return (
      <Button
        className="fixed bottom-4 right-4 z-[90] rounded-full w-16 h-16 shadow-lg"
        onClick={() => setIsOpen(true)}
      >
        <Bot className="w-8 h-8" />
        <span className="sr-only">Open Chat</span>
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-4 right-4 z-[95] w-[calc(100vw-32px)] sm:w-full max-w-sm h-[65vh] sm:h-[500px] flex flex-col shadow-2xl animate-in slide-in-from-bottom-5">
      <CardHeader className="flex flex-row items-start justify-between pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Bot className="w-6 h-6 text-primary" />
            CitySync Assistant
          </CardTitle>
          <CardDescription>Report issues with AI</CardDescription>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)}>
          <X className="w-4 h-4" />
        </Button>
      </CardHeader>

      <CardContent ref={chatContainerRef} className="flex-1 overflow-y-auto space-y-4 pr-3">
        {messages.length === 0 && !isLoading && (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground opacity-50">
            <Bot className="w-12 h-12 mb-2" />
            <p>Describe an issue or upload a photo.</p>
          </div>
        )}

        {messages.map((msg: any) => {
          const m = msg as any; // Cast to any to handle SDK v6 structure freely
          const isUser = m.role === 'user';
          // Render parts or content
          let contentNode: React.ReactNode = null;

          if (m.parts && m.parts.length > 0) {
            contentNode = m.parts.map((part: any, idx: number) => {
              if (part.type === 'text') {
                return <ReactMarkdown key={idx} className="prose prose-sm dark:prose-invert break-words">{part.text}</ReactMarkdown>;
              }
              if (part.type === 'tool-invocation') {
                const toolName = part.toolInvocation.toolName;
                const isCalling = part.toolInvocation.state === 'call';
                const hasResult = part.toolInvocation.state === 'result';

                return (
                  <div key={idx} className="mt-2 text-xs bg-muted/50 p-2 rounded border border-border">
                    <div className="flex items-center gap-2 font-mono">
                      {isCalling ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3 text-green-500" />}
                      {toolName}
                    </div>
                    {hasResult && (
                      <details className="mt-1">
                        <summary className="cursor-pointer opacity-70 hover:opacity-100">View Result</summary>
                        <pre className="mt-1 overflow-x-auto p-1 bg-background rounded">{JSON.stringify(part.toolInvocation.result, null, 2)}</pre>
                      </details>
                    )}
                  </div>
                )
              }
              return null;
            });
          } else {
            // Fallback for simple content
            contentNode = <ReactMarkdown className="prose prose-sm dark:prose-invert break-words">{m.content}</ReactMarkdown>;
          }

          // User image from 'data' (legacy compatibility)
          const userImage = m.data?.imageUrl;

          return (
            <div key={m.id} className={cn("flex gap-3", isUser ? 'justify-end' : 'justify-start')}>
              {!isUser && (
                <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-5 h-5" />
                </div>
              )}

              <div className={cn("max-w-[85%]", isUser ? 'text-right' : 'text-left')}>
                <div className={cn("p-3 rounded-2xl text-sm shadow-sm",
                  isUser ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-muted rounded-bl-none'
                )}>
                  {isUser && userImage && (
                    <div className="mb-2 relative w-full h-32 rounded-lg overflow-hidden border border-white/20">
                      <Image src={userImage} alt="Upload" fill className="object-cover" />
                    </div>
                  )}
                  {contentNode}
                </div>
              </div>

              {isUser && (
                <Avatar className="w-8 h-8 shrink-0 mt-1">
                  <AvatarImage src={avatarUrl || undefined} />
                  <AvatarFallback>{user?.name?.[0] || 'U'}</AvatarFallback>
                </Avatar>
              )}
            </div>
          );
        })}

        {isLoading && (messages.length === 0 || messages[messages.length - 1].role === 'user') && (
          <div className="flex gap-3 justify-start opacity-70">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0"><Bot className="w-5 h-5" /></div>
            <div className="bg-muted p-3 rounded-2xl rounded-bl-none">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-col gap-2 border-t pt-2">
        {imagePreview && (
          <div className="relative w-full p-2 border rounded bg-muted/20">
            <div className="relative h-16 w-20">
              <Image src={imagePreview} alt="Preview" fill className="object-cover rounded" />
            </div>
            <button onClick={() => { setImagePreview(null); setImageFile(null); }} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 shadow-sm hover:bg-red-600 transition-colors">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <form onSubmit={onSubmit} className="flex w-full items-end gap-2">
          <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
          <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={() => fileInputRef.current?.click()}>
            <Paperclip className="w-4 h-4" />
          </Button>

          <Textarea
            value={input}
            onChange={handleInputChange}
            placeholder={user ? "Type a message..." : "Please login..."}
            rows={1}
            className="resize-none py-3"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSubmit(e); } }}
            disabled={isUserLoading || !user}
          />

          <Button type="submit" size="icon" className="shrink-0" disabled={isLoading || (!input.trim() && !imageFile)}>
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </CardFooter>
    </Card>
  );
}
