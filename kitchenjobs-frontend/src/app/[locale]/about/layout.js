import StaticPublicSeoLayout from "@/components/seo/StaticPublicSeoLayout";
import { publicPageMetadata } from "@/lib/publicPageSeo";
export const generateMetadata = ({ params }) => publicPageMetadata("about", params);
export default function Layout(props) { return <StaticPublicSeoLayout {...props} page="about" />; }
