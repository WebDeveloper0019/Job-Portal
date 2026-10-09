import HelpArticleEditor from "@/components/support/HelpArticleEditor";
export default async function EditHelpArticlePage({ params }) { const { articleId } = await params; return <HelpArticleEditor articleId={articleId} />; }
