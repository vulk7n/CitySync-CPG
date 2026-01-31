"use client";

import { useState, useEffect } from "react";

export function TicketTime({ timestamp }: { timestamp: string }) {
  const [formatted, setFormatted] = useState("");

  useEffect(() => {
    if (timestamp) {
        const date = new Date(timestamp);
        setFormatted(date.toLocaleString());
    }
  }, [timestamp]);

  if (!formatted) {
    // You can return a placeholder or null while waiting for client-side rendering
    return <span className="w-32 h-4 bg-muted animate-pulse rounded-md inline-block" />;
  }

  return <time dateTime={timestamp}>{formatted}</time>;
}
