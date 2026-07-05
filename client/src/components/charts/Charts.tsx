import { analyticsSeries, departmentPerformance } from "@story/shared";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Card } from "@/components/ui/Card";

const colors = ["#14213D", "#C9A84C", "#2E7D6B", "#C65F5F", "#6A7FDB"];

export function ExperienceTrendChart() {
  return (
    <Card className="h-80">
      <h3 className="mb-4 text-base font-semibold text-ink">Experience trend</h3>
      <ResponsiveContainer width="100%" height="85%">
        <AreaChart data={analyticsSeries}>
          <defs>
            <linearGradient id="goldFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="5%" stopColor="#C9A84C" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#C9A84C" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.25)" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} />
          <YAxis tickLine={false} axisLine={false} />
          <Tooltip />
          <Area type="monotone" dataKey="satisfaction" stroke="#C9A84C" strokeWidth={3} fill="url(#goldFill)" />
          <Area type="monotone" dataKey="recognition" stroke="#14213D" strokeWidth={3} fill="transparent" />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function DepartmentBarChart() {
  return (
    <Card className="h-80">
      <h3 className="mb-4 text-base font-semibold text-ink">Department performance</h3>
      <ResponsiveContainer width="100%" height="85%">
        <BarChart data={departmentPerformance}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.25)" />
          <XAxis dataKey="department" tickLine={false} axisLine={false} />
          <YAxis tickLine={false} axisLine={false} />
          <Tooltip />
          <Bar dataKey="score" radius={[8, 8, 0, 0]}>
            {departmentPerformance.map((entry, index) => (
              <Cell key={entry.department} fill={colors[index % colors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function SurveyPieChart() {
  const data = [
    { name: "Promoters", value: 64 },
    { name: "Passives", value: 24 },
    { name: "At Risk", value: 12 }
  ];

  return (
    <Card className="h-80">
      <h3 className="mb-4 text-base font-semibold text-ink">Sentiment mix</h3>
      <ResponsiveContainer width="100%" height="85%">
        <PieChart>
          <Pie data={data} innerRadius={58} outerRadius={92} dataKey="value" paddingAngle={4}>
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={colors[index % colors.length]} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </Card>
  );
}
