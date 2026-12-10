"use client"

import { useState, useEffect } from "react"
import { useData } from "@/lib/data-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import LiveVideoFeed from "@/components/live-video-feed"
import { ThemeToggle } from "@/components/theme-toggle"
import {
  Calendar,
  Users,
  BookOpen,
  Filter,
  Plus,
  Trash2,
  UserCheck,
  UserX,
  Camera,
  Bell,
  BarChart3,
  FileText,
  GraduationCap,
  User,
  LogOut,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
} from "lucide-react"

const timeSlots = [
  "09:00 - 10:00",
  "10:00 - 11:00",
  "11:00 - 12:00",
  "12:00 - 13:00",
  "13:00 - 14:00",
  "14:00 - 15:00",
  "15:00 - 16:00",
]

const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]

export default function ReportPage() {
  const {
    students,
    teachers,
    subjects,
    timetable,
    addTimetableEntry,
    deleteTimetableEntry,
    markAttendance,
    getAttendanceForClass,
    getEnrolledStudents,
    getAttendanceCountsForStudentInSubject,
  } = useData()

  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCourse, setSelectedCourse] = useState("all")
  const [isAddingClass, setIsAddingClass] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<{ day: string; timeSlot: string } | null>(null)
  const [attendanceModal, setAttendanceModal] = useState<{
    isOpen: boolean
    timetableEntry: any
    classStudents: any[]
  }>({
    isOpen: false,
    timetableEntry: null,
    classStudents: [],
  })

  const [isCameraMode, setIsCameraMode] = useState(false)

  const [newClassForm, setNewClassForm] = useState({
    subjectId: "",
    teacherId: "",
    room: "",
    course: "",
  })

  // PDF & Excel Report Generator State
  const [reportStudent, setReportStudent] = useState("all")
  const [reportTeacher, setReportTeacher] = useState("all")
  const [reportSubject, setReportSubject] = useState("all")
  const [reportCourse, setReportCourse] = useState("all")
  const [reportSemester, setReportSemester] = useState("all")
  const [departmentFilter, setDepartmentFilter] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [monthFilter, setMonthFilter] = useState("")

  const [reportData, setReportData] = useState<{ summary: any; records: any[] } | null>(null)
  const [isLoadingReport, setIsLoadingReport] = useState(false)
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false)
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)

  const fetchReportData = async () => {
    setIsLoadingReport(true)
    setReportError(null)
    try {
      const params = new URLSearchParams()
      if (reportStudent !== "all") params.append("student_id", reportStudent)
      if (reportTeacher !== "all") params.append("teacher_id", reportTeacher)
      if (reportSubject !== "all") params.append("subject_id", reportSubject)
      if (reportCourse !== "all") params.append("course", reportCourse)
      if (reportSemester !== "all") params.append("semester", reportSemester)
      if (departmentFilter.trim()) params.append("department", departmentFilter.trim())
      if (dateFrom) params.append("date_from", dateFrom)
      if (dateTo) params.append("date_to", dateTo)
      if (monthFilter) params.append("month", monthFilter)

      const res = await fetch(`http://127.0.0.1:8000/api/reports/attendance?${params.toString()}`)
      if (!res.ok) throw new Error("Failed to fetch report data from backend")
      const data = await res.json()
      setReportData(data)
    } catch (err: any) {
      console.error(err)
      setReportError(err.message || "Failed to load database report")
    } finally {
      setIsLoadingReport(false)
    }
  }

  useEffect(() => {
    fetchReportData()
  }, [reportStudent, reportTeacher, reportSubject, reportCourse, reportSemester, dateFrom, dateTo, monthFilter])

  const handleDownloadPDF = async () => {
    setIsDownloadingPDF(true)
    try {
      const params = new URLSearchParams()
      if (reportStudent !== "all") params.append("student_id", reportStudent)
      if (reportTeacher !== "all") params.append("teacher_id", reportTeacher)
      if (reportSubject !== "all") params.append("subject_id", reportSubject)
      if (reportCourse !== "all") params.append("course", reportCourse)
      if (reportSemester !== "all") params.append("semester", reportSemester)
      if (departmentFilter.trim()) params.append("department", departmentFilter.trim())
      if (dateFrom) params.append("date_from", dateFrom)
      if (dateTo) params.append("date_to", dateTo)
      if (monthFilter) params.append("month", monthFilter)

      const res = await fetch(`http://127.0.0.1:8000/api/reports/attendance/pdf?${params.toString()}`)
      if (!res.ok) throw new Error("Failed to generate PDF report")
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `attendance_report_${new Date().toISOString().split("T")[0]}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err: any) {
      alert("Error downloading PDF: " + err.message)
    } finally {
      setIsDownloadingPDF(false)
    }
  }

  const handleDownloadExcel = async () => {
    setIsDownloadingExcel(true)
    try {
      const params = new URLSearchParams()
      if (reportStudent !== "all") params.append("student_id", reportStudent)
      if (reportTeacher !== "all") params.append("teacher_id", reportTeacher)
      if (reportSubject !== "all") params.append("subject_id", reportSubject)
      if (reportCourse !== "all") params.append("course", reportCourse)
      if (reportSemester !== "all") params.append("semester", reportSemester)
      if (departmentFilter.trim()) params.append("department", departmentFilter.trim())
      if (dateFrom) params.append("date_from", dateFrom)
      if (dateTo) params.append("date_to", dateTo)
      if (monthFilter) params.append("month", monthFilter)

      const res = await fetch(`http://127.0.0.1:8000/api/reports/attendance/excel?${params.toString()}`)
      if (!res.ok) throw new Error("Failed to generate Excel report")
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `attendance_report_${new Date().toISOString().split("T")[0]}.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err: any) {
      alert("Error downloading Excel: " + err.message)
    } finally {
      setIsDownloadingExcel(false)
    }
  }

  const courses = [...new Set(subjects.map((s) => s.course))]

  const handleLogout = () => {
    window.location.href = "/"
  }

  const createTimetableGrid = () => {
    const grid: any = {}
    weekDays.forEach((day) => {
      grid[day] = {}
      timeSlots.forEach((slot) => {
        const entry = timetable.find((t) => t.day === day && t.timeSlot === slot)
        if (entry) {
          const subject = subjects.find((s) => s.id === entry.subjectId)
          const teacher = teachers.find((t) => t.id === entry.teacherId)
          const enrolledStudents = getEnrolledStudents(entry.subjectId)

          grid[day][slot] = {
            ...entry,
            subject: subject?.name || "Unknown Subject",
            teacher: teacher?.name || "Unknown Teacher",
            studentCount: enrolledStudents.length,
            students: enrolledStudents,
          }
        }
      })
    })
    return grid
  }

  const timetableGrid = createTimetableGrid()

  const handleAddClass = () => {
    if (selectedSlot && newClassForm.subjectId && newClassForm.teacherId && newClassForm.room) {
      const subject = subjects.find((s) => s.id === Number.parseInt(newClassForm.subjectId))
      addTimetableEntry({
        day: selectedSlot.day,
        timeSlot: selectedSlot.timeSlot,
        subjectId: Number.parseInt(newClassForm.subjectId),
        teacherId: Number.parseInt(newClassForm.teacherId),
        room: newClassForm.room,
        course: subject?.course || newClassForm.course,
      })
      setIsAddingClass(false)
      setSelectedSlot(null)
      setNewClassForm({ subjectId: "", teacherId: "", room: "", course: "" })
    }
  }

  const handleSubjectClick = (classData: any) => {
    const classStudents = getEnrolledStudents(classData.subjectId) || []
    const attendanceRecords = getAttendanceForClass(classData.id)

    const studentsWithAttendance = classStudents.map((student) => {
      const record = attendanceRecords.find((r) => r.studentId === student.id)
      return {
        ...student,
        attendanceStatus: record?.status || "unmarked",
      }
    })

    setAttendanceModal({
      isOpen: true,
      timetableEntry: classData,
      classStudents: studentsWithAttendance,
    })
    setIsCameraMode(false)
  }

  const handleMarkAttendance = (studentId: number, status: "present" | "absent") => {
    if (attendanceModal.timetableEntry) {
      markAttendance(studentId, attendanceModal.timetableEntry.subjectId, status, attendanceModal.timetableEntry.id)

      setAttendanceModal((prev) => ({
        ...prev,
        classStudents: prev.classStudents.map((student) =>
          student.id === studentId ? { ...student, attendanceStatus: status } : student,
        ),
      }))
    }
  }

  const handleAutoAttendanceMarked = (studentId: number, studentName: string) => {
    console.log("[v0] Auto attendance marked for:", studentName)
    handleMarkAttendance(studentId, "present")
  }

  const handleRecognitionResult = (result: string, isSuccess: boolean) => {
    console.log("[v0] Recognition result:", result, "Success:", isSuccess)
  }

  const handleCloseModal = () => {
    setIsCameraMode(false)
    setAttendanceModal((prev) => ({ ...prev, isOpen: false }))
  }

  const filteredTimetable = () => {
    const filtered: any = {}
    weekDays.forEach((day) => {
      filtered[day] = {}
      timeSlots.forEach((slot) => {
        const classData = timetableGrid[day]?.[slot]
        if (classData) {
          const matchesSearch =
            searchTerm === "" ||
            classData.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
            classData.teacher.toLowerCase().includes(searchTerm.toLowerCase())

          const matchesCourse = selectedCourse === "all" || classData.course === selectedCourse

          if (matchesSearch && matchesCourse) {
            filtered[day][slot] = classData
          }
        }
      })
    })
    return filtered
  }

  const displayTimetable = filteredTimetable()

  const totalClasses = timetable.length

  const averageStudentsPerClass =
    totalClasses > 0
      ? Math.round(
          timetable.reduce((total, entry) => {
            const enrolledStudents = getEnrolledStudents(entry.subjectId)
            return total + enrolledStudents.length
          }, 0) / totalClasses,
        )
      : 0

  const sidebarItems = [
    { id: "dashboard", label: "Dashboard", icon: BarChart3, href: "/dashboard" },
    { id: "attendance", label: "Present", icon: UserCheck, href: "/attendance?tab=attendance" },
    { id: "absence", label: "Absence", icon: UserX, href: "/attendance?tab=absence" },
    { id: "report", label: "Report", icon: FileText, href: "/report" },
  ]

  const manageItems = [
    { id: "teacher", label: "Teacher", icon: GraduationCap, href: "/teacher" },
    { id: "student", label: "Student", icon: User, href: "/student" },
    { id: "subject", label: "Subject", icon: BookOpen, href: "/subject" },
  ]

  const handleNavigation = (item: any) => {
    if (item.href) {
      window.location.href = item.href
    }
  }

  return (
    <div className="flex h-screen bg-muted/60">
      <div className="w-64 bg-sidebar text-sidebar-foreground shadow-sm border-r border-sidebar-border">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-foreground">Attendify</h1>
        </div>

        <nav className="px-4 space-y-1">
          <div className="mb-6">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">ANALYSE</p>
            {sidebarItems.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item)}
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    item.id === "report"
                      ? "bg-primary/10 text-primary border-r-2 border-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  <Icon className="mr-3 h-5 w-5" />
                  {item.label}
                </button>
              )
            })}
          </div>

          <div className="mb-6">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">MANAGE</p>
            {manageItems.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item)}
                  className="w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                >
                  <Icon className="mr-3 h-5 w-5" />
                  {item.label}
                </button>
              )
            })}
          </div>

          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">CHAL CHLA NIKAL</p>
            <button
              onClick={handleLogout}
              className="w-full flex items-center px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground rounded-lg transition-colors"
            >
              <LogOut className="mr-3 h-5 w-5" />
              Logout
            </button>
          </div>
        </nav>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-card text-card-foreground shadow-sm border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-foreground">Report</h1>
              <p className="text-sm text-muted-foreground">Manage / Report</p>
            </div>
            <div className="flex items-center space-x-4">
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="relative">
                    <Bell className="h-5 w-5" />
                    <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-blue-600 text-xs p-0 flex items-center justify-center">
                      3
                    </Badge>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 p-2">
                  <div className="flex items-center justify-between px-2 py-1.5 border-b border-border mb-1">
                    <span className="font-semibold text-sm">Notifications</span>
                    <span className="text-xs text-blue-600 cursor-pointer hover:underline">Mark all as read</span>
                  </div>
                  <DropdownMenuItem className="flex flex-col items-start gap-1 p-2">
                    <div className="flex justify-between w-full">
                      <span className="text-xs font-semibold text-foreground">New teacher created</span>
                      <span className="text-[10px] text-muted-foreground">32 min ago</span>
                    </div>
                    <span className="text-xs text-muted-foreground font-normal">A new teacher account was successfully registered.</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="flex flex-col items-start gap-1 p-2">
                    <div className="flex justify-between w-full">
                      <span className="text-xs font-semibold text-foreground">Student attendance updated</span>
                      <span className="text-[10px] text-muted-foreground">56 min ago</span>
                    </div>
                    <span className="text-xs text-muted-foreground font-normal">Attendance records for BIT class have been updated.</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="flex flex-col items-start gap-1 p-2">
                    <div className="flex justify-between w-full">
                      <span className="text-xs font-semibold text-foreground">Absence processed</span>
                      <span className="text-[10px] text-muted-foreground">2 hrs ago</span>
                    </div>
                    <span className="text-xs text-muted-foreground font-normal">Substitute teacher auto-assigned for Leave Request.</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center space-x-2 hover:bg-muted/50">
                    <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                      <User className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <span className="text-sm font-medium text-foreground">Peterpan</span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600">
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6">
          <Tabs defaultValue="exports" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="exports">PDF & Excel Reports</TabsTrigger>
              <TabsTrigger value="timetable">Class Timetable</TabsTrigger>
              <TabsTrigger value="statistics">Statistics</TabsTrigger>
              <TabsTrigger value="summary">Summary Report</TabsTrigger>
            </TabsList>

            <TabsContent value="exports" className="space-y-6">
              {/* Report Filters Card */}
              <Card>
                <CardHeader>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-xl font-bold text-slate-800">
                        <FileText className="w-5 h-5 text-blue-600" />
                        Generate PDF & Excel Reports
                      </CardTitle>
                      <CardDescription>
                        Filter attendance records from MySQL database and export clean PDF & Excel reports.
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button
                        onClick={handleDownloadPDF}
                        disabled={isDownloadingPDF || isLoadingReport}
                        className="bg-red-600 hover:bg-red-700 text-white font-medium flex items-center gap-2"
                      >
                        {isDownloadingPDF ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Download className="w-4 h-4" />
                        )}
                        Download PDF
                      </Button>

                      <Button
                        onClick={handleDownloadExcel}
                        disabled={isDownloadingExcel || isLoadingReport}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium flex items-center gap-2"
                      >
                        {isDownloadingExcel ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <FileSpreadsheet className="w-4 h-4" />
                        )}
                        Download Excel
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2">
                    {/* Student Filter */}
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Student</label>
                      <Select value={reportStudent} onValueChange={setReportStudent}>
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

                    {/* Teacher Filter */}
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Teacher</label>
                      <Select value={reportTeacher} onValueChange={setReportTeacher}>
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue placeholder="All Teachers" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Teachers</SelectItem>
                          {teachers.map((t) => (
                            <SelectItem key={t.id} value={t.id.toString()}>
                              {t.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Subject Filter */}
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Subject</label>
                      <Select value={reportSubject} onValueChange={setReportSubject}>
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

                    {/* Class / Course Filter */}
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Class / Section</label>
                      <Select value={reportCourse} onValueChange={setReportCourse}>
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

                    {/* Semester Filter */}
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Semester</label>
                      <Select value={reportSemester} onValueChange={setReportSemester}>
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue placeholder="All Semesters" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Semesters</SelectItem>
                          <SelectItem value="First">First Semester</SelectItem>
                          <SelectItem value="Second">Second Semester</SelectItem>
                          <SelectItem value="Third">Third Semester</SelectItem>
                          <SelectItem value="Fourth">Fourth Semester</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Date From */}
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Date From</label>
                      <Input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>

                    {/* Date To */}
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Date To</label>
                      <Input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>

                    {/* Month Filter */}
                    <div>
                      <label className="text-xs font-semibold text-slate-500 mb-1 block">Month (YYYY-MM)</label>
                      <Input
                        type="month"
                        value={monthFilter}
                        onChange={(e) => setMonthFilter(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  {/* Reset Filters & Refresh */}
                  <div className="flex justify-end gap-3 pt-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-slate-500"
                      onClick={() => {
                        setReportStudent("all")
                        setReportTeacher("all")
                        setReportSubject("all")
                        setReportCourse("all")
                        setReportSemester("all")
                        setDepartmentFilter("")
                        setDateFrom("")
                        setDateTo("")
                        setMonthFilter("")
                      }}
                    >
                      Clear Filters
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs flex items-center gap-1.5"
                      onClick={fetchReportData}
                      disabled={isLoadingReport}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingReport ? "animate-spin" : ""}`} />
                      Refresh Data
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Data Preview & Summary */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg font-bold">Report Summary & Records</CardTitle>
                  <CardDescription>Real-time database query output</CardDescription>
                </CardHeader>
                <CardContent>
                  {isLoadingReport ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-2">
                      <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                      <p className="text-sm text-slate-500">Querying database records...</p>
                    </div>
                  ) : reportError ? (
                    <div className="p-4 bg-rose-50 text-rose-700 rounded-lg text-sm border border-rose-200">
                      {reportError}
                    </div>
                  ) : reportData ? (
                    <div className="space-y-6">
                      {/* Summary Cards */}
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div className="bg-slate-50 border p-3 rounded-lg text-center">
                          <p className="text-xs text-slate-500 font-medium">Total Classes</p>
                          <p className="text-xl font-bold text-slate-900">{reportData.summary.total_classes}</p>
                        </div>
                        <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-lg text-center">
                          <p className="text-xs text-emerald-600 font-medium">Present</p>
                          <p className="text-xl font-bold text-emerald-600">{reportData.summary.present}</p>
                        </div>
                        <div className="bg-rose-50 border border-rose-100 p-3 rounded-lg text-center">
                          <p className="text-xs text-rose-600 font-medium">Absent</p>
                          <p className="text-xl font-bold text-rose-600">{reportData.summary.absent}</p>
                        </div>
                        <div className="bg-amber-50 border border-amber-100 p-3 rounded-lg text-center">
                          <p className="text-xs text-amber-600 font-medium">Late</p>
                          <p className="text-xl font-bold text-amber-600">{reportData.summary.late}</p>
                        </div>
                        <div className="bg-blue-500/10 border border-blue-100 p-3 rounded-lg text-center">
                          <p className="text-xs text-blue-600 font-medium">Attendance %</p>
                          <p className="text-xl font-bold text-blue-600">{reportData.summary.attendance_percentage}%</p>
                        </div>
                      </div>

                      {/* Records Table */}
                      <div className="overflow-x-auto border rounded-lg">
                        <table className="w-full text-xs text-left border-collapse">
                          <thead className="bg-slate-100 text-slate-700 font-semibold border-b">
                            <tr>
                              <th className="p-3">Date</th>
                              <th className="p-3">Student ID</th>
                              <th className="p-3">Student Name</th>
                              <th className="p-3">Subject</th>
                              <th className="p-3">Status</th>
                              <th className="p-3">Time Slot</th>
                              <th className="p-3">Teacher</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {reportData.records.length > 0 ? (
                              reportData.records.map((r, idx) => (
                                <tr key={r.id || idx} className="hover:bg-slate-50">
                                  <td className="p-3 font-medium text-slate-900">{r.date}</td>
                                  <td className="p-3">{r.student_id}</td>
                                  <td className="p-3 font-medium">{r.student_name}</td>
                                  <td className="p-3">{r.subject_name} ({r.subject_code})</td>
                                  <td className="p-3">
                                    <Badge
                                      variant={
                                        r.status?.toLowerCase() === "present"
                                          ? "default"
                                          : r.status?.toLowerCase() === "absent"
                                          ? "destructive"
                                          : "outline"
                                      }
                                      className={
                                        r.status?.toLowerCase() === "present"
                                          ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                                          : ""
                                      }
                                    >
                                      {r.status}
                                    </Badge>
                                  </td>
                                  <td className="p-3">{r.class_time}</td>
                                  <td className="p-3">{r.teacher_name || "-"}</td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan={7} className="p-6 text-center text-slate-400 italic">
                                  No attendance records found matching the selected filters.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="timetable" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Filter className="w-5 h-5" />
                    Filters
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <Input
                        placeholder="Search by subject or teacher..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full"
                      />
                    </div>
                    <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="Select Course" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Courses</SelectItem>
                        {courses.map((course) => (
                          <SelectItem key={course} value={course}>
                            {course}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Weekly Class Timetable</CardTitle>
                  <CardDescription>
                    Click on subject names to mark attendance. Click empty slots to add classes.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr>
                          <th className="border border-border p-3 bg-muted/60 text-left font-medium">Time</th>
                          {weekDays.map((day) => (
                            <th
                              key={day}
                              className="border border-border p-3 bg-muted/60 text-center font-medium min-w-48"
                            >
                              {day}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {timeSlots.map((slot) => (
                          <tr key={slot}>
                            <td className="border border-border p-3 bg-muted/60 font-medium text-sm">{slot}</td>
                            {weekDays.map((day) => {
                              const classData = displayTimetable[day]?.[slot]
                              return (
                                <td key={`${day}-${slot}`} className="border border-border p-2">
                                  {classData ? (
                                    <div className="space-y-2">
                                      <button
                                        onClick={() => handleSubjectClick(classData)}
                                        className="font-medium text-sm text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                                      >
                                        {classData.subject}
                                      </button>
                                      <div className="text-xs text-muted-foreground">{classData.teacher}</div>
                                      <div className="flex items-center justify-between">
                                        <Badge variant="secondary" className="text-xs">
                                          {classData.course}
                                        </Badge>
                                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                          <Users className="w-3 h-3" />
                                          {classData.studentCount}
                                        </div>
                                      </div>
                                      <div className="text-xs text-muted-foreground">{classData.room}</div>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          deleteTimetableEntry(classData.id)
                                        }}
                                        className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </Button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setSelectedSlot({ day, timeSlot: slot })
                                        setIsAddingClass(true)
                                      }}
                                      className="w-full text-muted-foreground text-xs text-center py-4 hover:bg-muted/50 hover:text-muted-foreground rounded"
                                    >
                                      <Plus className="w-4 h-4 mx-auto mb-1" />
                                      Add Class
                                    </button>
                                  )}
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="statistics" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{students.length}</div>
                    <p className="text-xs text-muted-foreground">Enrolled students</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Teachers</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{teachers.length}</div>
                    <p className="text-xs text-muted-foreground">Active teachers</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Subjects</CardTitle>
                    <BookOpen className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{subjects.length}</div>
                    <p className="text-xs text-muted-foreground">Available subjects</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Weekly Classes</CardTitle>
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{timetable.length}</div>
                    <p className="text-xs text-muted-foreground">Total scheduled classes</p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="summary" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Summary Report</CardTitle>
                  <CardDescription>Comprehensive overview of the academic schedule and enrollment</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <h3 className="font-medium mb-3">Teacher Workload</h3>
                      <div className="space-y-2">
                        {teachers.map((teacher) => {
                          const teacherSubjects = subjects.filter((s) => s.teacherId === teacher.id)
                          return (
                            <div key={teacher.id} className="flex justify-between items-center p-2 bg-muted/60 rounded">
                              <span className="text-sm">{teacher.name}</span>
                              <Badge variant="outline">{teacherSubjects.length} subjects</Badge>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-medium mb-3">Class Capacity</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center p-2 bg-muted/60 rounded-lg">
                          <span className="text-sm text-muted-foreground">Average Students per Class</span>
                          <Badge variant="outline">{averageStudentsPerClass} students</Badge>
                        </div>
                        <div className="flex justify-between items-center p-2 bg-muted/60 rounded-lg">
                          <span className="text-sm text-muted-foreground">Total Weekly Classes</span>
                          <Badge variant="outline">{totalClasses} classes</Badge>
                        </div>
                        <div className="flex justify-between items-center p-2 bg-muted/60 rounded-lg">
                          <span className="text-sm text-muted-foreground">Active Courses</span>
                          <Badge variant="outline">{courses.length} courses</Badge>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-medium mb-3">Subject Distribution</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {subjects.map((subject) => {
                        const teacher = teachers.find((t) => t.id === subject.teacherId)
                        const enrolledStudents = getEnrolledStudents(subject.id)

                        return (
                          <div key={subject.id} className="p-4 border rounded-lg">
                            <h4 className="font-medium text-blue-600">{subject.name}</h4>
                            <p className="text-sm text-muted-foreground mt-1">Code: {subject.code}</p>
                            <p className="text-sm text-muted-foreground">Teacher: {teacher?.name || "Unassigned"}</p>
                            <p className="text-sm text-muted-foreground">Course: {subject.course}</p>
                            <div className="mt-2 flex items-center gap-1">
                              <Users className="w-4 h-4 text-muted-foreground" />
                              <span className="text-sm text-muted-foreground">{enrolledStudents.length} students</span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <Dialog open={isAddingClass} onOpenChange={setIsAddingClass}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Class</DialogTitle>
                <DialogDescription>
                  Add a new class to {selectedSlot?.day} at {selectedSlot?.timeSlot}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="subject">Subject</Label>
                  <Select
                    value={newClassForm.subjectId}
                    onValueChange={(value) => setNewClassForm((prev) => ({ ...prev, subjectId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((subject) => (
                        <SelectItem key={subject.id} value={subject.id.toString()}>
                          {subject.name} ({subject.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="teacher">Teacher</Label>
                  <Select
                    value={newClassForm.teacherId}
                    onValueChange={(value) => setNewClassForm((prev) => ({ ...prev, teacherId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Teacher" />
                    </SelectTrigger>
                    <SelectContent>
                      {teachers.map((teacher) => (
                        <SelectItem key={teacher.id} value={teacher.id.toString()}>
                          {teacher.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="room">Room</Label>
                  <Input
                    id="room"
                    value={newClassForm.room}
                    onChange={(e) => setNewClassForm((prev) => ({ ...prev, room: e.target.value }))}
                    placeholder="e.g., Room 101"
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleAddClass} className="flex-1">
                    Add Class
                  </Button>
                  <Button variant="outline" onClick={() => setIsAddingClass(false)} className="flex-1">
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={attendanceModal.isOpen} onOpenChange={handleCloseModal}>
            <DialogContent className="w-[95vw] max-w-6xl h-[90vh] max-h-[90vh] overflow-hidden flex flex-col">
              <DialogHeader className="flex-shrink-0">
                <DialogTitle>Mark Attendance</DialogTitle>
                <DialogDescription>
                  {attendanceModal.timetableEntry?.subject} - {attendanceModal.timetableEntry?.teacher}
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 overflow-y-auto space-y-4">
                <div className="flex items-center justify-between p-4 bg-muted/60 rounded-lg flex-wrap gap-2">
                  <div className="flex items-center gap-4 flex-wrap">
                    <Button
                      variant={!isCameraMode ? "default" : "outline"}
                      onClick={() => setIsCameraMode(false)}
                      className="flex items-center gap-2"
                    >
                      <UserCheck className="w-4 h-4" />
                      Manual Mode
                    </Button>
                    <Button
                      variant={isCameraMode ? "default" : "outline"}
                      onClick={() => setIsCameraMode(true)}
                      className="flex items-center gap-2"
                    >
                      <Camera className="w-4 h-4" />
                      Camera Mode
                    </Button>
                  </div>
                </div>

                {isCameraMode && (
                  <LiveVideoFeed
                    enrolledStudents={attendanceModal.classStudents}
                    onAttendanceMarked={handleAutoAttendanceMarked}
                    onRecognitionResult={handleRecognitionResult}
                    className="px-4"
                  />
                )}

                <div className="space-y-4 px-4">
                  <h3 className="font-medium">
                    {isCameraMode ? "Enrolled Students (for reference)" : "Mark Attendance Manually"}
                  </h3>
                  <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                    {attendanceModal.classStudents.map((student) => {
                      const counts = getAttendanceCountsForStudentInSubject(
                        student.id,
                        attendanceModal.timetableEntry?.subjectId,
                      )

                      return (
                        <div key={student.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">
                              <span className="text-sm text-muted-foreground mr-3">
                                {counts.presentCount} / {counts.totalClasses}
                                {counts.totalClasses > 0 && (
                                  <span className="text-xs text-muted-foreground ml-2">({Math.round((counts.presentCount / counts.totalClasses) * 100)}%)</span>
                                )}
                              </span>
                              {student.name}
                            </div>

                            <div className="text-sm text-muted-foreground truncate">{student.email}</div>

                            <div className="text-xs text-muted-foreground">
                              {student.faceData ? "✅ Face data available" : "❌ No face data"}
                            </div>

                            <div className="text-xs mt-1">
                              <Badge
                                variant={
                                  student.attendanceStatus === "present"
                                    ? "default"
                                    : student.attendanceStatus === "absent"
                                    ? "destructive"
                                    : "secondary"
                                }
                                className="text-xs"
                              >
                                {student.attendanceStatus === "present"
                                  ? "Present"
                                  : student.attendanceStatus === "absent"
                                  ? "Absent"
                                  : "Unmarked"}
                              </Badge>
                            </div>
                          </div>

                          <div className="flex gap-2 flex-shrink-0 ml-4">
                            <Button
                              variant={student.attendanceStatus === "present" ? "default" : "outline"}
                              size="sm"
                              onClick={() => handleMarkAttendance(student.id, "present")}
                              className="flex items-center gap-1"
                              disabled={isCameraMode}
                            >
                              <UserCheck className="w-4 h-4" />
                              Present
                            </Button>

                            <Button
                              variant={student.attendanceStatus === "absent" ? "destructive" : "outline"}
                              size="sm"
                              onClick={() => handleMarkAttendance(student.id, "absent")}
                              className="flex items-center gap-1"
                              disabled={isCameraMode}
                            >
                              <UserX className="w-4 h-4" />
                              Absent
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-end p-4 border-t flex-shrink-0">
                <Button variant="outline" onClick={handleCloseModal}>
                  Close
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </main>
      </div>
    </div>
  )
}
