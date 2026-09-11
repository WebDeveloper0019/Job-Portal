import { publicPageMetadata } from "@/lib/publicPageSeo";

export const generateMetadata = ({ params }) => publicPageMetadata("internships", params);

export default function InternshipsLayout({ children }) {
  return children;
}
