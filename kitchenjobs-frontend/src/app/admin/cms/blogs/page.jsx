import {
  Search,
  Filter,
  Download,
  Eye,
  Edit3,
  MoreVertical,
  Plus,
  FileText,
  BookOpen,
  Clock3,
  TrendingUp,
  CalendarDays,
  User,
  ImageIcon,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";

const stats = [
  { title: "Total Blogs", value: "4", change: "+4 live", icon: FileText },
  { title: "Published Blogs", value: "4", change: "100%", icon: CheckCircle2 },
  { title: "Avg. Read Time", value: "5.8 min", change: "+SEO", icon: Clock3 },
  { title: "Career Categories", value: "4", change: "Active", icon: BookOpen },
];

const blogs = [
  {
    slug: "how-to-write-chef-resume",
    title: "How To Write A Professional Chef Resume",
    category: "Resume Tips",
    date: "June 18, 2026",
    readTime: "6 min read",
    author: "KitchenJobs Team",
    image: "/images/blogs/chef-resume.jpg",
    sections: 4,
    status: "Published",
  },
  {
    slug: "top-interview-questions-for-cooks",
    title: "Top Interview Questions For Cooks And Kitchen Staff",
    category: "Interview Guide",
    date: "June 15, 2026",
    readTime: "5 min read",
    author: "KitchenJobs Team",
    image: "/images/blogs/cook-interview.jpg",
    sections: 3,
    status: "Published",
  },
  {
    slug: "how-to-get-hotel-job-in-india",
    title: "How To Get A Hotel Job In India",
    category: "Career Advice",
    date: "June 10, 2026",
    readTime: "7 min read",
    author: "KitchenJobs Team",
    image: "/images/blogs/hotel-job.jpg",
    sections: 3,
    status: "Published",
  },
  {
    slug: "bakery-career-guide",
    title: "Bakery Career Guide For Beginners",
    category: "Bakery Jobs",
    date: "June 05, 2026",
    readTime: "5 min read",
    author: "KitchenJobs Team",
    image: "/images/blogs/bakery-career.jpg",
    sections: 2,
    status: "Published",
  },
];

export default function AdminBlogsPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">CMS</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">Blogs</h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Manage KitchenJobs career content, resume guides, interview articles,
            hotel job resources and SEO blogs used to bring organic candidate
            traffic.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Download size={14} />
            Export
          </button>

        <Link href="/admin/cms/blogs/add">
                 <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600">
                 <Plus size={14} />
                Add Blog
                </button>
        </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                  <Icon size={18} />
                </div>

                <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-600">
                  {item.change}
                </span>
              </div>

              <p className="mt-4 text-xs font-medium text-gray-500">
                {item.title}
              </p>

              <h3 className="mt-1 text-xl font-bold text-gray-900">
                {item.value}
              </h3>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Blog Content Library
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Review published articles, categories, slugs, images and content
              sections used on the public blog pages.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search blogs..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 sm:w-60"
              />
            </div>

            <button className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-orange-200 hover:text-orange-600">
              <Filter size={14} />
              Filter
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-[11px] uppercase tracking-wide text-gray-500">
                <th className="px-3 py-3 font-semibold">Blog</th>
                <th className="px-3 py-3 font-semibold">Slug</th>
                <th className="px-3 py-3 font-semibold">Category</th>
                <th className="px-3 py-3 font-semibold">Author</th>
                <th className="px-3 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Read Time</th>
                <th className="px-3 py-3 font-semibold">Sections</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody>
              {blogs.map((blog) => (
                <tr
                  key={blog.slug}
                  className="border-b border-gray-100 transition hover:bg-orange-50/40"
                >
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 text-orange-700">
                        <ImageIcon size={18} />
                      </div>

                      <div>
                        <p className="max-w-[260px] truncate text-xs font-semibold text-gray-900">
                          {blog.title}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          {blog.image}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3">
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[10px] font-semibold text-gray-600">
                      {blog.slug}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-semibold text-orange-600">
                      {blog.category}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs text-gray-700">
                      <User size={12} className="text-gray-400" />
                      {blog.author}
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs text-gray-700">
                      <CalendarDays size={12} className="text-gray-400" />
                      {blog.date}
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <p className="flex items-center gap-1 text-xs text-gray-700">
                      <Clock3 size={12} className="text-gray-400" />
                      {blog.readTime}
                    </p>
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600">
                      <BookOpen size={12} />
                      {blog.sections}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <span className="inline-flex rounded-full bg-green-50 px-2.5 py-0.5 text-[10px] font-semibold text-green-600">
                      {blog.status}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <button className="rounded-md border border-gray-200 p-1.5 text-gray-600 transition hover:border-orange-200 hover:text-orange-600">
                        <Eye size={13} />
                      </button>

                      <button className="rounded-md border border-gray-200 p-1.5 text-blue-600 transition hover:bg-blue-50">
                        <Edit3 size={13} />
                      </button>

                      <button className="rounded-md border border-gray-200 p-1.5 text-gray-500 transition hover:bg-gray-50">
                        <MoreVertical size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            SEO Content Focus
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Blogs should target chef resumes, hotel jobs, kitchen interviews,
            bakery careers and hospitality hiring keywords.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Candidate Growth
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Career blogs help candidates improve resumes, prepare for interviews
            and discover hospitality jobs on KitchenJobs.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900">
            Publishing Rule
          </h3>
          <p className="mt-1.5 text-xs text-gray-500">
            Every blog should have a unique slug, clear category, featured image,
            excerpt and structured content sections.
          </p>
        </div>
      </div>
    </div>
  );
}