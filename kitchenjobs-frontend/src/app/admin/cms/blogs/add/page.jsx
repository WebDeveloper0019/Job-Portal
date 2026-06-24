import {
  ArrowLeft,
  Save,
  ImageIcon,
  Plus,
  Trash2,
  Eye,
  FileText,
  Search,
  BookOpen,
} from "lucide-react";
import Link from "next/link";

const categories = [
  "Resume Tips",
  "Interview Guide",
  "Career Advice",
  "Bakery Jobs",
  "Hotel Jobs",
  "Employer Guide",
];

export default function AddBlogPage() {
  return (
    <div className="space-y-5 text-[13px]">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-orange-600">CMS / Blogs</p>
          <h1 className="mt-1 text-xl font-bold text-gray-900">
            Add New Blog
          </h1>
          <p className="mt-1.5 max-w-xl text-xs text-gray-500">
            Create SEO-friendly career content for KitchenJobs candidates,
            including resume guides, interview tips and hospitality job advice.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/cms/blogs"
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600"
          >
            <ArrowLeft size={14} />
            Back
          </Link>

          <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-orange-200 hover:text-orange-600">
            <Eye size={14} />
            Preview
          </button>

          <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600">
            <Save size={14} />
            Publish Blog
          </button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_330px]">
        <div className="space-y-5">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-gray-900">
              Blog Information
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Add the main public details shown on the blog listing and blog
              detail page.
            </p>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Blog Title
                </label>
                <input
                  type="text"
                  placeholder="How To Write A Professional Chef Resume"
                  className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Slug
                </label>
                <input
                  type="text"
                  placeholder="how-to-write-chef-resume"
                  className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Category
                </label>
                <select className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100">
                  <option>Select Category</option>
                  {categories.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Author
                </label>
                <input
                  type="text"
                  placeholder="KitchenJobs Team"
                  className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Publish Date
                </label>
                <input
                  type="date"
                  className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Read Time
                </label>
                <input
                  type="text"
                  placeholder="6 min read"
                  className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="text-xs font-semibold text-gray-700">
                Excerpt
              </label>
              <textarea
                rows={4}
                placeholder="Write a short summary shown on blog cards..."
                className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  Blog Content Sections
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Add structured headings and content paragraphs for the blog
                  detail page.
                </p>
              </div>

              <button className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-600 transition hover:bg-orange-100">
                <Plus size={14} />
                Add Section
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="rounded-xl border border-gray-100 bg-gray-50/70 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold text-gray-900">
                      Section {item}
                    </p>

                    <button className="rounded-md border border-gray-200 bg-white p-1.5 text-red-500 transition hover:bg-red-50">
                      <Trash2 size={13} />
                    </button>
                  </div>

                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Section heading"
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                    />

                    <textarea
                      rows={4}
                      placeholder="Write section content..."
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-gray-900">
              SEO Settings
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Add SEO metadata to improve Google visibility for KitchenJobs
              career articles.
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-700">
                  SEO Title
                </label>
                <input
                  type="text"
                  placeholder="Professional Chef Resume Guide | KitchenJobs"
                  className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Meta Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Write meta description for search engines..."
                  className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Focus Keywords
                </label>
                <input
                  type="text"
                  placeholder="chef resume, kitchen jobs, hospitality career"
                  className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-gray-900">
              Featured Image
            </h2>

            <div className="mt-4 flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 text-center">
              <ImageIcon size={28} className="text-gray-400" />
              <p className="mt-2 text-xs font-semibold text-gray-700">
                Upload blog image
              </p>
              <p className="mt-1 text-[11px] text-gray-500">
                JPG, PNG or WebP recommended
              </p>
            </div>

            <input
              type="text"
              placeholder="/images/blogs/chef-resume.jpg"
              className="mt-3 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-gray-900">
              Publish Settings
            </h2>

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Status
                </label>
                <select className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100">
                  <option>Draft</option>
                  <option>Published</option>
                  <option>Scheduled</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700">
                  Visibility
                </label>
                <select className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100">
                  <option>Public</option>
                  <option>Private</option>
                </select>
              </div>

              <div className="rounded-lg bg-orange-50 p-3">
                <p className="text-xs font-semibold text-orange-700">
                  Publishing Rule
                </p>
                <p className="mt-1 text-[11px] text-orange-700">
                  Make sure title, slug, image, excerpt and at least one content
                  section are added before publishing.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-gray-900">
              Content Checklist
            </h2>

            <div className="mt-4 space-y-3">
              {[
                ["Title added", FileText],
                ["SEO metadata added", Search],
                ["Content sections added", BookOpen],
                ["Featured image added", ImageIcon],
              ].map(([text, Icon]) => (
                <div key={text} className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-50 text-green-600">
                    <Icon size={14} />
                  </div>
                  <span className="text-xs font-medium text-gray-700">
                    {text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}