import dynamic from 'next/dynamic';
import { Skeleton } from "@/components/ui/skeleton";

const SingleIssueMap = dynamic(
  () => import('./single-issue-map-inner'),
  { 
    ssr: false,
    loading: () => <Skeleton className="w-full h-full min-h-[300px]" />,
  }
);

export default SingleIssueMap;
