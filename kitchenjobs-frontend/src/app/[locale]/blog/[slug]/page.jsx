import SingleBlogPage from "@/app/blog/[slug]/page";
import { getPublicBlogSeoData } from "@/lib/publicContentSeo";

export default async function Page({ params }) {
  const resolved = await params;
  const initialData = await getPublicBlogSeoData(resolved.slug, resolved.locale);
  return <SingleBlogPage params={params} initialData={initialData} />;
}
