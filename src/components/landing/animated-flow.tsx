"use client";

import { Smartphone, Building, ShieldCheck, ArrowRight, User } from 'lucide-react';
import { cn } from '@/lib/utils';

const FlowNode = ({ icon, title, description, className }: { icon: React.ReactNode, title: string, description: string, className?: string }) => (
  <div className={cn("flow-node flex flex-col items-center text-center p-4 rounded-lg", className)}>
    <div className="icon-wrapper bg-background/50 border-2 border-transparent rounded-full p-4 mb-3 transition-all duration-500">
      {icon}
    </div>
    <h3 className="text-md font-semibold mb-1">{title}</h3>
    <p className="text-xs text-muted-foreground">{description}</p>
  </div>
);

const FlowArrow = ({ className }: { className?: string }) => (
  <div className={cn("flow-arrow flex-1 flex items-center justify-center", className)}>
    <ArrowRight className="w-8 h-8 text-muted-foreground/50 transition-all duration-500" />
  </div>
);

export default function AnimatedFlow() {
  return (
    <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 p-4 bg-muted/50 rounded-xl border">
      <FlowNode
        icon={<User className="w-10 h-10 text-primary" />}
        title="1. Citizen Reports"
        description="A resident identifies a local issue and reports it via the CitySync app."
        className="animate-flow-step-1"
      />
      <FlowArrow className="animate-flow-step-2 rotate-90 md:rotate-0" />
      <FlowNode
        icon={<ShieldCheck className="w-10 h-10 text-primary" />}
        title="2. AI-Powered Platform"
        description="Our AI analyzes, categorizes, and prioritizes the report instantly."
        className="animate-flow-step-3"
      />
      <FlowArrow className="animate-flow-step-4 rotate-90 md:rotate-0" />
      <FlowNode
        icon={<Building className="w-10 h-10 text-primary" />}
        title="3. Government Responds"
        description="The right department is notified and dispatches resources to resolve the issue."
        className="animate-flow-step-5"
      />
    </div>
  );
}
