import BlogPage from "@/app/blog/page";
import { getPublicBlogListing } from "@/lib/publicContentSeo";

export default async function Page({ params }) {
  const { locale } = await params;
  return <BlogPage initialData={await getPublicBlogListing(locale)} />;
}
