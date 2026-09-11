import { publicPageMetadata } from "@/lib/publicPageSeo";

export const generateMetadata = ({ params }) => publicPageMetadata("jobs", params);
export default function JobsLayout({ children }) { return children; }
