"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

export function CandidateActivityChart({ data, formatDisplayDate }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis
          dataKey="date"
          tickFormatter={formatDisplayDate}
          tick={{ fontSize: 11, fill: "#64748b" }}
        />
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
        <Tooltip
          labelFormatter={formatDisplayDate}
          contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }}
        />
        <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
        <Area
          type="monotone"
          dataKey="started"
          name="Started Candidates"
          stroke="#4f46e5"
          fill="#818cf8"
          fillOpacity={0.2}
          strokeWidth={2}
        />
        <Area
          type="monotone"
          dataKey="completed"
          name="Completed Tests"
          stroke="#10b981"
          fill="#34d399"
          fillOpacity={0.2}
          strokeWidth={2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function TestCompletionChart({ data, formatDisplayDate }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis
          dataKey="date"
          tickFormatter={formatDisplayDate}
          tick={{ fontSize: 11, fill: "#64748b" }}
        />
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
        <Tooltip
          labelFormatter={formatDisplayDate}
          contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }}
        />
        <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
        <Line
          type="monotone"
          dataKey="started"
          name="Started Attempts"
          stroke="#2563eb"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
        <Line
          type="monotone"
          dataKey="submitted"
          name="Submitted Attempts"
          stroke="#0d9488"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function AverageScoreChart({ data, formatDisplayDate }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis
          dataKey="date"
          tickFormatter={formatDisplayDate}
          tick={{ fontSize: 11, fill: "#64748b" }}
        />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748b" }} />
        <Tooltip
          labelFormatter={formatDisplayDate}
          formatter={(val) => [`${val}%`, "Average Score"]}
          contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }}
        />
        <Line
          type="monotone"
          dataKey="averageScore"
          name="Average Score"
          stroke="#8b5cf6"
          strokeWidth={2.5}
          dot={{ r: 3 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function CompletionRateChart({ data, formatDisplayDate }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis
          dataKey="date"
          tickFormatter={formatDisplayDate}
          tick={{ fontSize: 11, fill: "#64748b" }}
        />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748b" }} />
        <Tooltip
          labelFormatter={formatDisplayDate}
          formatter={(val) => [`${val}%`, "Completion Rate"]}
          contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }}
        />
        <Area
          type="monotone"
          dataKey="completionRate"
          name="Completion Rate"
          stroke="#f59e0b"
          fill="#fbbf24"
          fillOpacity={0.2}
          strokeWidth={2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function GameUsageBarChart({ games }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={games} layout="vertical" margin={{ left: 20, right: 30 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
        <YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 11, fill: "#334155", fontWeight: 600 }} />
        <Tooltip
          formatter={(val) => [`${val} Assessments`, "Test Volume"]}
          contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }}
        />
        <Bar dataKey="assessmentsUsedIn" fill="#3b82f6" radius={[0, 8, 8, 0]} barSize={20} />
      </BarChart>
    </ResponsiveContainer>
  );
}
