"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Calendar, ChevronLeft, ChevronRight, Loader2, Info, RefreshCw } from "lucide-react"
import { useData } from "@/lib/data-context"

interface HeatmapDay {
  date: string
  total_classes: number
  present_count: number
  absent_count: number
  late_count: number
  attendance_percentage: number
  level: "high" | "medium" | "low" | "none"
}

interface HeatmapData {
  daily: HeatmapDay[]
  summary: {
    total_days: number
    total_classes: number
    total_present: number
    total_absent: number
    total_late: number
    overall_percentage: number
  }
}

export default function AttendanceHeatmap() {
  const { students, subjects } = useData()
  
  const [selectedStudent, setSelectedStudent] = useState<string>("all")
  const [selectedSubject, setSelectedSubject] = useState<string>("all")
  const [selectedCourse, setSelectedCourse] = useState<string>("all")
  
  const currentDate = new Date()
  const [currentYear, setCurrentYear] = useState<number>(currentDate.getFullYear())
  const [currentMonth, setCurrentMonth] = useState<number>(currentDate.getMonth() + 1) // 1-12

  const [heatmapData, setHeatmapData] = useState<HeatmapData | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]

  const courses = Array.from(new Set(students.map(s => s.course).filter(Boolean)))

  const fetchHeatmapData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (selectedStudent !== "all") params.append("student_id", selectedStudent)
      if (selectedSubject !== "all") params.append("subject_id", selectedSubject)
      if (selectedCourse !== "all") params.append("course", selectedCourse)
      params.append("year", currentYear.toString())
      params.append("month", currentMonth.toString())

      const res = await fetch(`http://127.0.0.1:8000/api/analytics/heatmap?${params.toString()}`)
      if (!res.ok) throw new Error("Failed to fetch attendance heatmap analytics")
      const data = await res.json()
      setHeatmapData(data)
    } catch (err: any) {
      console.error(err)
      setError(err.message || "Could not load heatmap data")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchHeatmapData()
  }, [selectedStudent, selectedSubject, selectedCourse, currentYear, currentMonth])

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12)
      setCurrentYear(prev => prev - 1)
    } else {
      setCurrentMonth(prev => prev - 1)
    }
  }

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1)
      setCurrentYear(prev => prev + 1)
    } else {
      setCurrentMonth(prev => prev + 1)
    }
  }

  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate()
  const firstDayOfWeek = new Date(currentYear, currentMonth - 1, 1).getDay()

  const dailyMap = new Map<string, HeatmapDay>()
  if (heatmapData?.daily) {
    heatmapData.daily.forEach(d => dailyMap.set(d.date, d))
  }

  const renderCellColor = (dayData?: HeatmapDay) => {
    if (!dayData || dayData.total_classes === 0) return "bg-slate-100 dark:bg-slate-800/60 text-slate-400 border-transparent"
    switch (dayData.level) {
      case "high":
        return "bg-emerald-500 text-white font-medium shadow-sm hover:bg-emerald-600 border-emerald-600"
      case "medium":
        return "bg-amber-400 text-amber-950 font-medium shadow-sm hover:bg-amber-500 border-amber-500"
      case "low":
        return "bg-rose-500 text-white font-medium shadow-sm hover:bg-rose-600 border-rose-600"
      default:
        return "bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent"
    }
  }

  return (
    <Card className="w-full shadow-md border-slate-200 dark:border-slate-800">
      <CardHeader className="pb-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <Calendar className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              Attendance Heatmap Analytics
            </CardTitle>
            <CardDescription className="text-sm text-slate-500">
              Interactive calendar view tracking daily attendance rates and activity
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handlePrevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-semibold min-w-[130px] text-center">
              {monthNames[currentMonth - 1]} {currentYear}
            </span>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 mt-3">
          <div>
            <label className="text-xs font-semibold text-slate-500 mb-1 block">Student</label>
            <Select value={selectedStudent} onValueChange={setSelectedStudent}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="All Students" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Students</SelectItem>
                {students.map((s) => (
                  <SelectItem key={s.id} value={s.id.toString()}>
                    {s.name} ({s.course})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 mb-1 block">Subject</label>
            <Select value={selectedSubject} onValueChange={setSelectedSubject}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="All Subjects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Subjects</SelectItem>
                {subjects.map((sub) => (
                  <SelectItem key={sub.id} value={sub.id.toString()}>
                    {sub.name} ({sub.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 mb-1 block">Class / Section</label>
            <Select value={selectedCourse} onValueChange={setSelectedCourse}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="All Classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {courses.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-end">
            <Button
              variant="outline"
              size="sm"
              className="w-full h-9 text-xs flex items-center justify-center gap-1.5"
              onClick={fetchHeatmapData}
              disabled={isLoading}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Refresh Analytics
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="text-sm text-slate-500">Querying database analytics...</p>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-rose-600 bg-rose-50 dark:bg-rose-950/20 rounded-lg border border-rose-200 dark:border-rose-900">
            <p className="font-semibold text-sm">Error Loading Heatmap</p>
            <p className="text-xs mt-1">{error}</p>
          </div>
        ) : (
          <TooltipProvider>
            <div className="space-y-6">
              {heatmapData?.summary && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div className="text-center p-2">
                    <p className="text-xs text-slate-500 font-medium">Total Classes</p>
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{heatmapData.summary.total_classes}</p>
                  </div>
                  <div className="text-center p-2">
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Present</p>
                    <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{heatmapData.summary.total_present}</p>
                  </div>
                  <div className="text-center p-2">
                    <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">Absent</p>
                    <p className="text-lg font-bold text-rose-600 dark:text-rose-400">{heatmapData.summary.total_absent}</p>
                  </div>
                  <div className="text-center p-2">
                    <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">Attendance %</p>
                    <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{heatmapData.summary.overall_percentage}%</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-7 text-center text-xs font-semibold text-slate-500 border-b pb-2">
                <div>Sun</div>
                <div>Mon</div>
                <div>Tue</div>
                <div>Wed</div>
                <div>Thu</div>
                <div>Fri</div>
                <div>Sat</div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="h-10 sm:h-12 rounded-lg bg-transparent" />
                ))}

                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1
                  const dayStr = `${currentYear}-${String(currentMonth).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`
                  const dayData = dailyMap.get(dayStr)
                  const cellClass = renderCellColor(dayData)

                  return (
                    <Tooltip key={dayStr}>
                      <TooltipTrigger asChild>
                        <div
                          className={`h-10 sm:h-12 rounded-lg border flex flex-col items-center justify-center transition-all cursor-pointer select-none ${cellClass}`}
                        >
                          <span className="text-xs sm:text-sm font-semibold">{dayNum}</span>
                          {dayData && dayData.total_classes > 0 && (
                            <span className="text-[10px] opacity-90 hidden sm:inline">
                              {dayData.attendance_percentage}%
                            </span>
                          )}
                        </div>
                      </TooltipTrigger>
                      <TooltipContent className="p-3 max-w-xs shadow-xl border bg-slate-900 text-white rounded-lg">
                        <div className="space-y-1.5 text-xs">
                          <p className="font-bold border-b border-slate-700 pb-1 text-slate-200">
                            {monthNames[currentMonth - 1]} {dayNum}, {currentYear}
                          </p>
                          {dayData && dayData.total_classes > 0 ? (
                            <>
                              <div className="flex justify-between gap-4">
                                <span className="text-slate-400">Total Classes:</span>
                                <span className="font-semibold">{dayData.total_classes}</span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-emerald-400">Present Count:</span>
                                <span className="font-semibold text-emerald-400">{dayData.present_count}</span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-rose-400">Absent Count:</span>
                                <span className="font-semibold text-rose-400">{dayData.absent_count}</span>
                              </div>
                              <div className="flex justify-between gap-4 border-t border-slate-700 pt-1">
                                <span className="text-indigo-300 font-semibold">Attendance:</span>
                                <span className="font-bold text-indigo-300">{dayData.attendance_percentage}%</span>
                              </div>
                            </>
                          ) : (
                            <p className="text-slate-400 italic">No attendance records for this date</p>
                          )}
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  )
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                  <Info className="h-3.5 w-3.5" />
                  Legend:
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded bg-emerald-500 inline-block" />
                    <span className="text-slate-600 dark:text-slate-300">High (≥85%)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded bg-amber-400 inline-block" />
                    <span className="text-slate-600 dark:text-slate-300">Medium (60-84%)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded bg-rose-500 inline-block" />
                    <span className="text-slate-600 dark:text-slate-300">Low (&lt;60%)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 inline-block" />
                    <span className="text-slate-500">No Data</span>
                  </div>
                </div>
              </div>
            </div>
          </TooltipProvider>
        )}
      </CardContent>
    </Card>
  )
}
