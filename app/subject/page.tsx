"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useData } from "@/lib/data-context"
import { ThemeToggle } from "@/components/theme-toggle"
import {
  Bell,
  Search,
  BarChart3,
  UserCheck,
  UserX,
  FileText,
  GraduationCap,
  User,
  LogOut,
  Edit,
  Trash2,
  Users,
  BookOpen,
  ChevronDown,
} from "lucide-react"

export default function Subject() {
  const [activeNav, setActiveNav] = useState("subject")
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCourse, setSelectedCourse] = useState("All")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isEnrollmentModalOpen, setIsEnrollmentModalOpen] = useState(false)
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null)
  const [editingSubjectId, setEditingSubjectId] = useState<number | null>(null)

  const {
    subjects,
    students,
    teachers,
    addSubject,
    updateSubject,
    deleteSubject,
    enrollStudentInSubject,
    unenrollStudentFromSubject,
    getEnrolledStudents,
  } = useData()

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    course: "",
    teacher: "",
  })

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

  const courses = [
    "All",
    "B.Tech",
    "BCA",
    "BSc",
    "BA",
    "BBA",
    "B.Com",
    "M.Tech",
    "MCA",
    "MSc",
    "MA",
    "MBA",
    "BIT",
    "CSIT",
    "BSc.IT",
  ]

  const filteredSubjects = subjects.filter((subject) => {
    const matchesSearch =
      subject.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      subject.course.toLowerCase().includes(searchTerm.toLowerCase()) ||
      subject.teacher.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCourse = selectedCourse === "All" || subject.course === selectedCourse

    return matchesSearch && matchesCourse
  })

  const handleNavigation = (item: any) => {
    if (item.href) {
      window.location.href = item.href
    } else {
      setActiveNav(item.id)
    }
  }

  const handleLogout = () => {
    window.location.href = "/"
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (formData.name && formData.code && formData.course && formData.teacher) {
      if (editingSubjectId) {
        updateSubject(editingSubjectId, {
          name: formData.name,
          code: formData.code,
          course: formData.course,
          teacher: formData.teacher,
        })
        setIsEditModalOpen(false)
        setEditingSubjectId(null)
      } else {
        addSubject({
          name: formData.name,
          code: formData.code,
          course: formData.course,
          teacher: formData.teacher,
        })
      }
      setIsModalOpen(false)
      setFormData({ name: "", code: "", course: "", teacher: "" })
    }
  }

  const handleReset = () => {
    setFormData({ name: "", code: "", course: "", teacher: "" })
  }

  const handleCancel = () => {
    setIsModalOpen(false)
    setIsEditModalOpen(false)
    setSelectedSubjectId(null)
    setEditingSubjectId(null)
    setFormData({ name: "", code: "", course: "", teacher: "" })
  }

  const handleEdit = (subject: any) => {
    setFormData({
      name: subject.name,
      code: subject.code,
      course: subject.course,
      teacher: subject.teacher,
    })
    setEditingSubjectId(subject.id)
    setIsEditModalOpen(true)
  }

  const handleDelete = (subjectId: number) => {
    if (window.confirm("Are you sure you want to delete this subject?")) {
      deleteSubject(subjectId)
    }
  }

  const handleEnrollment = (subjectId: number) => {
    setSelectedSubjectId(subjectId)
    setIsEnrollmentModalOpen(true)
  }

  const handleEnrollmentToggle = (studentId: number, isEnrolled: boolean) => {
    if (selectedSubjectId) {
      if (isEnrolled) {
        enrollStudentInSubject(studentId, selectedSubjectId)
      } else {
        unenrollStudentFromSubject(studentId, selectedSubjectId)
      }
    }
  }

  const closeEnrollmentModal = () => {
    setIsEnrollmentModalOpen(false)
    setSelectedSubjectId(null)
  }

  const enrolledStudents = selectedSubjectId ? getEnrolledStudents(selectedSubjectId) : []
  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId)

  return (
    <div className="min-h-screen bg-background text-foreground flex">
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
                    activeNav === item.id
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
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    activeNav === item.id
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

      <div className="flex-1 flex flex-col">
        <header className="bg-card text-card-foreground shadow-sm border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input placeholder="Search" className="pl-10 w-80 bg-muted/60 border-border" />
              </div>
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

        <main className="flex-1 p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-blue-600 mb-2">Subject</h2>
              <div className="text-sm text-muted-foreground">
                <span>Manage</span> <span className="mx-2">/</span> <span>Subject</span>
                {(isModalOpen || isEditModalOpen) && (
                  <>
                    <span className="mx-2">/</span>
                    <span>{editingSubjectId ? "Edit Subject" : "Add Subject"}</span>
                  </>
                )}
                {isEnrollmentModalOpen && (
                  <>
                    <span className="mx-2">/</span>
                    <span>Enroll Students</span>
                  </>
                )}
              </div>
            </div>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => setIsModalOpen(true)}>
              Add Subject
            </Button>
          </div>

          <div className="bg-card rounded-lg shadow-sm border">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">Current Subjects</h3>
                <div className="flex items-center space-x-4">
                  <select
                    value={selectedCourse}
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    className="px-3 py-2 border border-border bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-ring text-sm"
                  >
                    {courses.map((course) => (
                      <option key={course} value={course}>
                        {course === "All" ? "All Courses" : course}
                      </option>
                    ))}
                  </select>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                    <Input
                      placeholder="Search..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 w-64 bg-muted/60 border-border"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/60 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      #
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Subject name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Course
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Enrolled Students
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Assigned Teacher
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-card divide-y divide-gray-200">
                  {filteredSubjects.map((subject, index) => (
                    <tr key={subject.id} className="hover:bg-muted/50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">{index + 1}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">{subject.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">{subject.course}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                        {(() => {
                          const enrolled = getEnrolledStudents(subject.id)
                          const count = enrolled.length
                          return (
                            <Badge variant="secondary" className="bg-blue-500/100/15 text-blue-700 dark:text-blue-300">
                              {count} student{count !== 1 ? "s" : ""}
                            </Badge>
                          )
                        })()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">{subject.teacher}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 hover:bg-emerald-500/10"
                            onClick={() => handleEnrollment(subject.id)}
                            title="Manage Enrollment"
                          >
                            <Users className="h-4 w-4 text-green-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 hover:bg-blue-500/10"
                            onClick={() => handleEdit(subject)}
                          >
                            <Edit className="h-4 w-4 text-blue-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 hover:bg-red-500/10"
                            onClick={() => handleDelete(subject.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      <Dialog open={isEnrollmentModalOpen} onOpenChange={closeEnrollmentModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">
              Enroll Students - {selectedSubject?.name}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="text-sm text-muted-foreground mb-4">
              Select students to enroll in this subject. Currently enrolled: {enrolledStudents.length} students
            </div>

            <div className="max-h-96 overflow-y-auto space-y-3">
              {students.map((student) => {
                const isEnrolled = selectedSubjectId
                  ? getEnrolledStudents(selectedSubjectId).some((s) => s.id === student.id)
                  : false
                return (
                  <div key={student.id} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50">
                    <Checkbox
                      id={`student-${student.id}`}
                      checked={isEnrolled}
                      onCheckedChange={(checked) => handleEnrollmentToggle(student.id, checked as boolean)}
                    />
                    <div className="flex-1">
                      <label
                        htmlFor={`student-${student.id}`}
                        className="text-sm font-medium text-foreground cursor-pointer"
                      >
                        {student.name}
                      </label>
                      <div className="text-xs text-muted-foreground">
                        {student.course} - {student.semester} Semester
                      </div>
                    </div>
                    <Badge variant={isEnrolled ? "default" : "secondary"} className="text-xs">
                      {isEnrolled ? "Enrolled" : "Not Enrolled"}
                    </Badge>
                  </div>
                )
              })}
            </div>

            <div className="flex justify-end space-x-2 pt-4 border-t">
              <Button variant="outline" onClick={closeEnrollmentModal}>
                Done
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isModalOpen || isEditModalOpen} onOpenChange={handleCancel}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">
              {editingSubjectId ? "Edit Subject" : "Add Subject"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Subject Name</label>
              <Input
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="Enter subject name"
                className="w-full"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Subject Code</label>
              <Input
                type="text"
                value={formData.code}
                onChange={(e) => handleInputChange("code", e.target.value)}
                placeholder="Enter subject code"
                className="w-full"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Course</label>
              <select
                value={formData.course}
                onChange={(e) => handleInputChange("course", e.target.value)}
                className="w-full px-3 py-2 border border-border bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                required
              >
                <option value="">Select Course</option>
                {courses.slice(1).map((course) => (
                  <option key={course} value={course}>
                    {course}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Teacher</label>
              <select
                value={formData.teacher}
                onChange={(e) => handleInputChange("teacher", e.target.value)}
                className="w-full px-3 py-2 border border-border bg-background text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                required
              >
                <option value="">Select Teacher</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.name}>
                    {teacher.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button type="button" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
              <Button type="button" variant="outline" onClick={handleReset}>
                Reset
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">
                {editingSubjectId ? "Update Subject" : "Add Subject"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
