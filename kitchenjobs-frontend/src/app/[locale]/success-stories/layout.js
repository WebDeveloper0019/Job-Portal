import StaticPublicSeoLayout from "@/components/seo/StaticPublicSeoLayout";
import { publicPageMetadata } from "@/lib/publicPageSeo";
export const generateMetadata = ({ params }) => publicPageMetadata("success-stories", params);
export default function Layout(props) { return <StaticPublicSeoLayout {...props} page="success-stories" />; }
