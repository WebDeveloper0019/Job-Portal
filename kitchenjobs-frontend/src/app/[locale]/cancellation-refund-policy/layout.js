import StaticPublicSeoLayout from "@/components/seo/StaticPublicSeoLayout";
import { publicPageMetadata } from "@/lib/publicPageSeo";
export const generateMetadata = ({ params }) => publicPageMetadata("cancellation-refund-policy", params);
export default function Layout(props) { return <StaticPublicSeoLayout {...props} page="cancellation-refund-policy" />; }
