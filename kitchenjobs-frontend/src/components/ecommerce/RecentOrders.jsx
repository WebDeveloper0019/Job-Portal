import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import Badge from "../ui/badge/Badge";
import Image from "next/image";
import Link from "next/link";

const tableData = [
  {
    id: 1,
    name: "Senior Chef",
    experience: "5+ Years",
    department: "Kitchen Operations",
    salary: "₹55,000",
    status: "Shortlisted",
    image: "/images/user/user-01.jpg",
  },
  {
    id: 2,
    name: "Sous Chef",
    experience: "3+ Years",
    department: "Hot Kitchen",
    salary: "₹40,000",
    status: "Pending",
    image: "/images/user/user-02.jpg",
  },
  {
    id: 3,
    name: "Pastry Chef",
    experience: "4+ Years",
    department: "Bakery",
    salary: "₹48,000",
    status: "Shortlisted",
    image: "/images/user/user-03.jpg",
  },
  {
    id: 4,
    name: "Commis Chef",
    experience: "1+ Year",
    department: "Kitchen Operations",
    salary: "₹25,000",
    status: "Rejected",
    image: "/images/user/user-04.jpg",
  },
  {
    id: 5,
    name: "Kitchen Supervisor",
    experience: "6+ Years",
    department: "Management",
    salary: "₹65,000",
    status: "Shortlisted",
    image: "/images/user/user-05.jpg",
  },
];

export default function RecentOrders() {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            Recent Applications
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 hover:text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
          >
            Filter
          </button>
          <Link href="/admin/applications">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 hover:text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
          >
            View All
          </button>
          </Link>
        </div>
      </div>

      <div className="max-w-full overflow-x-auto">
        <Table>
          <TableHeader className="border-y border-gray-100 dark:border-gray-800">
            <TableRow>
              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                Candidate
              </TableCell>

              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                Department
              </TableCell>

              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                Salary
              </TableCell>

              <TableCell
                isHeader
                className="py-3 text-start text-xs font-medium text-gray-500 dark:text-gray-400"
              >
                Status
              </TableCell>
            </TableRow>
          </TableHeader>

          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
            {tableData.map((candidate) => (
              <TableRow key={candidate.id}>
                <TableCell className="py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-[50px] w-[50px] overflow-hidden rounded-full">
                      <Image
                        src={candidate.image}
                        alt={candidate.name}
                        width={50}
                        height={50}
                        className="h-[50px] w-[50px] object-cover"
                      />
                    </div>

                    <div>
                      <p className="font-medium text-gray-800 dark:text-white/90">
                        {candidate.name}
                      </p>

                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {candidate.experience}
                      </span>
                    </div>
                  </div>
                </TableCell>

                <TableCell className="py-3 text-sm text-gray-500 dark:text-gray-400">
                  {candidate.department}
                </TableCell>

                <TableCell className="py-3 text-sm text-gray-500 dark:text-gray-400">
                  {candidate.salary}
                </TableCell>

                <TableCell className="py-3">
                  <Badge
                    size="sm"
                    color={
                      candidate.status === "Shortlisted"
                        ? "success"
                        : candidate.status === "Pending"
                        ? "warning"
                        : "error"
                    }
                  >
                    {candidate.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}