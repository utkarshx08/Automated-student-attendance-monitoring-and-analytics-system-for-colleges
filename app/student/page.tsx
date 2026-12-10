"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useData } from "@/lib/data-context"
import { PhotoCapture } from "@/components/photo-capture"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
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
  BookOpen,
  LogOut,
  Edit,
  Trash2,
  ChevronDown,
  Camera,
} from "lucide-react"

const courseOptions = [
  { value: "B.Tech", label: "Bachelor of Technology (B.Tech)" },
  { value: "BCA", label: "Bachelor of Computer Applications (BCA)" },
  { value: "BSc", label: "Bachelor of Science (BSc)" },
  { value: "BA", label: "Bachelor of Arts (BA)" },
  { value: "BBA", label: "Bachelor of Business Administration (BBA)" },
  { value: "B.Com", label: "Bachelor of Commerce (B.Com)" },
  { value: "BIT", label: "Bachelor of Information Technology (BIT)" },
  { value: "CSIT", label: "Computer Science and Information Technology (CSIT)" },
  { value: "BIM", label: "Bachelor in Information Management (BIM)" },
  { value: "M.Tech", label: "Master of Technology (M.Tech)" },
  { value: "MCA", label: "Master of Computer Applications (MCA)" },
  { value: "MSc", label: "Master of Science (MSc)" },
  { value: "MA", label: "Master of Arts (MA)" },
  { value: "MBA", label: "Master of Business Administration (MBA)" },
]

export default function Student() {
  const [activeNav, setActiveNav] = useState("student")
  const [searchTerm, setSearchTerm] = useState("")
  const { students, addStudent, updateStudent, deleteStudent } = useData()
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false)
  const [photoStudentId, setPhotoStudentId] = useState<number | null>(null)
  const [editingStudentId, setEditingStudentId] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    course: "",
    email: "",
    username: "",
    password: "",
    semester: "",
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (formData.name && formData.course && formData.email && formData.username && formData.password) {
      if (editingStudentId) {
        updateStudent(editingStudentId, formData)
        setIsEditModalOpen(false)
        setEditingStudentId(null)
      } else {
        addStudent({
          name: formData.name,
          course: formData.course,
          email: formData.email,
          username: formData.username,
          password: formData.password,
          semester: formData.semester || "First",
        })
        setIsAddModalOpen(false)
      }
      setFormData({ name: "", course: "", email: "", username: "", password: "", semester: "" })
    }
  }

  const handleReset = () => {
    setFormData({ name: "", course: "", email: "", username: "", password: "", semester: "" })
  }

  const handleCancel = () => {
    setFormData({ name: "", course: "", email: "", username: "", password: "", semester: "" })
    setIsAddModalOpen(false)
    setIsEditModalOpen(false)
    setEditingStudentId(null)
  }

  const handleEdit = (student: any) => {
    setFormData({
      name: student.name,
      course: student.course,
      email: student.email,
      username: student.username,
      password: student.password,
      semester: student.semester || "",
    })
    setEditingStudentId(student.id)
    setIsEditModalOpen(true)
  }

  const handleDelete = (studentId: number) => {
    if (window.confirm("Are you sure you want to delete this student?")) {
      deleteStudent(studentId)
    }
  }

  const handleLogout = () => {
    window.location.href = "/"
  }

  const handleTakePhoto = (student: any) => {
    setPhotoStudentId(student.id)
    setIsPhotoModalOpen(true)
  }

  const handlePhotosCapture = (photos: string[]) => {
    console.log(`[v0] Photos captured for student ${photoStudentId}:`, photos.length)
    setIsPhotoModalOpen(false)
    setPhotoStudentId(null)
  }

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
    } else {
      setActiveNav(item.id)
    }
  }

  const filteredStudents = students.filter(
    (student) =>
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.course.toLowerCase().includes(searchTerm.toLowerCase()),
  )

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
              <h2 className="text-3xl font-bold text-blue-600 mb-2">Student</h2>
              <div className="text-sm text-muted-foreground">
                <span>Manage</span> <span className="mx-2">/</span> <span>Student</span>
                {isAddModalOpen ||
                  (isEditModalOpen && (
                    <>
                      <span className="mx-2">/</span> <span>{editingStudentId ? "Edit Student" : "Add Student"}</span>
                    </>
                  ))}
              </div>
            </div>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => setIsAddModalOpen(true)}>
              Add student
            </Button>
          </div>

          <Card className="bg-card">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-foreground">Current Student</CardTitle>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Search..."
                    className="pl-10 w-64 bg-muted/60 border-border"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-4 font-medium text-foreground">#</th>
                      <th className="text-left py-3 px-4 font-medium text-foreground">Student name</th>
                      <th className="text-left py-3 px-4 font-medium text-foreground">Course</th>
                      <th className="text-left py-3 px-4 font-medium text-foreground">Semester</th>
                      <th className="text-left py-3 px-4 font-medium text-foreground">email</th>
                      <th className="text-left py-3 px-4 font-medium text-foreground">username</th>
                      <th className="text-left py-3 px-4 font-medium text-foreground">password</th>
                      <th className="text-left py-3 px-4 font-medium text-foreground">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((student, index) => (
                      <tr key={student.id} className="border-b border-border hover:bg-muted/50">
                        <td className="py-3 px-4 text-muted-foreground">{index + 1}</td>
                        <td className="py-3 px-4 text-foreground">{student.name}</td>
                        <td className="py-3 px-4 text-muted-foreground">{student.course}</td>
                        <td className="py-3 px-4 text-muted-foreground">{student.semester || "First"}</td>
                        <td className="py-3 px-4 text-muted-foreground">{student.email}</td>
                        <td className="py-3 px-4 text-muted-foreground">{student.username}</td>
                        <td className="py-3 px-4 text-muted-foreground">{student.password}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 hover:bg-emerald-500/10"
                              onClick={() => handleTakePhoto(student)}
                              title="Take Photo for Face Recognition"
                            >
                              <Camera className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 hover:bg-blue-500/10"
                              onClick={() => handleEdit(student)}
                            >
                              <Edit className="h-4 w-4 text-blue-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 hover:bg-red-500/10"
                              onClick={() => handleDelete(student.id)}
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
            </CardContent>
          </Card>
        </main>
      </div>

      <Dialog
        open={isAddModalOpen || isEditModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsAddModalOpen(false)
            setIsEditModalOpen(false)
            setEditingStudentId(null)
            setFormData({ name: "", course: "", email: "", username: "", password: "", semester: "" })
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">
              {editingStudentId ? "Edit student" : "Add a student"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Student name</label>
              <Input
                name="name"
                placeholder="Name"
                value={formData.name}
                onChange={handleInputChange}
                className="w-full"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Email</label>
              <Input
                name="email"
                type="email"
                placeholder="sam@gmail.com"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Username</label>
                <Input
                  name="username"
                  placeholder="Username"
                  value={formData.username}
                  onChange={handleInputChange}
                  className="w-full"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Password</label>
                <Input
                  name="password"
                  type="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Course</label>
                <Select value={formData.course} onValueChange={(value) => handleSelectChange("course", value)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a course" />
                  </SelectTrigger>
                  <SelectContent>
                    {courseOptions.map((course) => (
                      <SelectItem key={course.value} value={course.value}>
                        {course.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Semester</label>
                <Select value={formData.semester} onValueChange={(value) => handleSelectChange("semester", value)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select semester" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="First">First Semester</SelectItem>
                    <SelectItem value="Second">Second Semester</SelectItem>
                    <SelectItem value="Third">Third Semester</SelectItem>
                    <SelectItem value="Fourth">Fourth Semester</SelectItem>
                    <SelectItem value="Fifth">Fifth Semester</SelectItem>
                    <SelectItem value="Sixth">Sixth Semester</SelectItem>
                    <SelectItem value="Seventh">Seventh Semester</SelectItem>
                    <SelectItem value="Eighth">Eighth Semester</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex space-x-3 pt-4">
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">
                {editingStudentId ? "Update" : "Submit"}
              </Button>
              <Button type="button" variant="secondary" onClick={handleReset}>
                Reset
              </Button>
              <Button type="button" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isPhotoModalOpen} onOpenChange={setIsPhotoModalOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground flex items-center space-x-2">
              <Camera className="h-5 w-5 text-green-600" />
              <span>Take Photo for Face Recognition</span>
            </DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            {photoStudentId && (
              <PhotoCapture studentId={photoStudentId} onPhotosCapture={handlePhotosCapture} mode="training" />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
