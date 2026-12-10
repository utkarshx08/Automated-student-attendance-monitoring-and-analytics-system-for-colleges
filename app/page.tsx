"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ThemeToggle } from "@/components/theme-toggle"

export default function LoginPage() {
  const [userType, setUserType] = useState("teacher")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(false)
  const [selectedInstitution, setSelectedInstitution] = useState("")

  // Registration modal state
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false)
  const [registerForm, setRegisterForm] = useState({
    name: "",
    course: "",
    email: "",
    username: "",
    password: "",
    semester: "",
  })
  const { addStudent } = require("@/lib/data-context").useData()

  const handleRegisterInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setRegisterForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleRegisterStudent = () => {
    if (!registerForm.name || !registerForm.username || !registerForm.password || !registerForm.course) {
      alert("Please fill all required fields.")
      return
    }
    addStudent({
      name: registerForm.name,
      course: registerForm.course,
      email: registerForm.email,
      username: registerForm.username,
      password: registerForm.password,
      semester: registerForm.semester,
    })
    setIsRegisterModalOpen(false)
    setRegisterForm({ name: "", course: "", email: "", username: "", password: "", semester: "" })
    alert("Student registered! You can now sign in.")
  }

  const institutions = [
    "Punjab University, Chandigarh",
    "Panjab University, Chandigarh",
    "Guru Nanak Dev University, Amritsar",
    "Punjabi University, Patiala",
    "Thapar Institute of Engineering & Technology, Patiala",
    "Lovely Professional University, Phagwara",
    "Chandigarh University, Mohali",
    "DAV College, Chandigarh",
    "Government College for Girls, Chandigarh",
    "Post Graduate Government College, Chandigarh",
    "Punjab Engineering College, Chandigarh",
    "Chitkara University, Rajpura",
    "Sant Longowal Institute of Engineering & Technology, Longowal",
    "Dr. B.R. Ambedkar National Institute of Technology, Jalandhar",
    "Indian Institute of Technology Ropar",
    "All India Institute of Medical Sciences, Bathinda",
    "Government Medical College, Patiala",
    "Khalsa College, Amritsar",
    "Guru Gobind Singh College for Women, Chandigarh",
    "Government College, Ludhiana",
  ]

  const handleSignIn = () => {
    if (!selectedInstitution) {
      alert("Please select your institution before signing in.")
      return
    }

    // If signing in as the demo student 'anuj', ensure their totals are set so the dashboard shows low attendance
    try {
        if (userType === "student" && username === "anuj") {
        const saved = JSON.parse(localStorage.getItem("attendify-students") || "[]")
        const existingIndex = saved.findIndex((s: any) => s.username === "anuj")
        if (existingIndex > -1) {
          // set totals so overall attendance ≈ 61% (11 present / 18 total)
          saved[existingIndex].totalPresentDay = 11
          saved[existingIndex].totalAbsenceDay = 7
        } else {
          // add a demo Anuj record if not present
          saved.push({ id: 4, name: "Anuj Kumar", email: "anuj@example.com", username: "anuj", password: "anuj", course: "BIT", semester: "First", totalPresentDay: 11, totalAbsenceDay: 7 })
        }
        localStorage.setItem("attendify-students", JSON.stringify(saved))
      }
    } catch (e) {
      // ignore localStorage errors
    }

    localStorage.setItem("attendify-user-type", userType)
    localStorage.setItem("attendify-username", username)
    localStorage.setItem("attendify-institution", selectedInstitution)

    if (userType === "student") {
      window.location.href = "/student-dashboard"
    } else {
      window.location.href = "/dashboard"
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-indigo-50/70 to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/60 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between p-6">
        <h1 className="text-2xl font-bold text-foreground">Attendify</h1>
        <ThemeToggle />
      </div>

      {/* Main Content */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Side - Hero Content */}
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-5xl font-bold text-foreground leading-tight">Attendance</h2>
              <h2 className="text-5xl font-bold text-primary leading-tight">for your business</h2>
            </div>
            <p className="text-muted-foreground text-lg leading-relaxed max-w-lg">
              Quickly track attendance and get concise class reports.
            </p>
          </div>

          {/* Right Side - Login Form */}
          <div className="flex justify-center lg:justify-end">
            <Card className="w-full max-w-md bg-card text-card-foreground shadow-lg border border-border">
              <CardContent className="p-8 space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="institution" className="text-sm font-medium text-foreground">
                    Select Your Institution
                  </Label>
                  <Select value={selectedInstitution} onValueChange={setSelectedInstitution}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choose your school or college" />
                    </SelectTrigger>
                    <SelectContent>
                      {institutions.map((institution) => (
                        <SelectItem key={institution} value={institution}>
                          {institution}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div
                    className={`flex items-center space-x-2 p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                      userType === "teacher"
                        ? "border-blue-500 bg-blue-500/10 dark:bg-blue-500/15"
                        : "border-border hover:border-muted-foreground/50"
                    }`}
                    onClick={() => setUserType("teacher")}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        userType === "teacher" ? "border-blue-500" : "border-muted-foreground/50"
                      }`}
                    >
                      {userType === "teacher" && <div className="w-2 h-2 rounded-full bg-blue-500"></div>}
                    </div>
                    <span className="text-sm font-medium text-foreground">Teacher</span>
                  </div>

                  <div
                    className={`flex items-center space-x-2 p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                      userType === "admin"
                        ? "border-blue-500 bg-blue-500/10 dark:bg-blue-500/15"
                        : "border-border hover:border-muted-foreground/50"
                    }`}
                    onClick={() => setUserType("admin")}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        userType === "admin" ? "border-blue-500" : "border-muted-foreground/50"
                      }`}
                    >
                      {userType === "admin" && <div className="w-2 h-2 rounded-full bg-blue-500"></div>}
                    </div>
                    <span className="text-sm font-medium text-foreground">Admin</span>
                  </div>

                  <div
                    className={`flex items-center space-x-2 p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                      userType === "student"
                        ? "border-green-500 bg-green-500/10 dark:bg-green-500/15"
                        : "border-border hover:border-muted-foreground/50"
                    }`}
                    onClick={() => setUserType("student")}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        userType === "student" ? "border-green-500" : "border-muted-foreground/50"
                      }`}
                    >
                      {userType === "student" && <div className="w-2 h-2 rounded-full bg-green-500"></div>}
                    </div>
                    <span className="text-sm font-medium text-foreground">Student</span>
                  </div>
                </div>

                {/* Username Field */}
                <div className="space-y-2">
                  <Label htmlFor="username" className="text-sm font-medium text-foreground">
                    Username
                  </Label>
                  <Input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full"
                  />
                </div>

                {/* Password Field */}
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium text-foreground">
                    Password
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full"
                  />
                </div>

                {/* Remember Me Checkbox */}
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="remember"
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                    className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                  />
                  <Label htmlFor="remember" className="text-sm text-foreground">
                    Remember me
                  </Label>
                </div>

                {/* Sign In Button */}
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
                  onClick={handleSignIn}
                >
                  Sign in
                </Button>

                {/* Forgot Password Link */}
                <div className="text-center">
                  <button className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    Forgot password?
                  </button>
                </div>

                {/* Register Link */}
                <div className="text-center text-sm text-muted-foreground">
                  {"Don't have an account? "}
                  <button
                    className="text-primary hover:underline font-medium transition-colors"
                    onClick={() => setIsRegisterModalOpen(true)}
                  >
                    Register here
                  </button>
                </div>

                {/* Registration Modal */}
                {isRegisterModalOpen && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs">
                    <div className="bg-card text-card-foreground border border-border rounded-xl shadow-xl w-full max-w-md p-8 relative">
                      <button
                        className="absolute top-3 right-3 text-muted-foreground hover:text-foreground text-xl leading-none"
                        onClick={() => setIsRegisterModalOpen(false)}
                      >
                        &times;
                      </button>
                      <h2 className="text-2xl font-bold mb-4 text-foreground">Student Registration</h2>
                      <div className="space-y-4">
                        <div>
                          <Label className="block text-sm font-medium text-foreground mb-1">Name</Label>
                          <Input
                            type="text"
                            name="name"
                            value={registerForm.name}
                            onChange={handleRegisterInputChange}
                          />
                        </div>
                        <div>
                          <Label className="block text-sm font-medium text-foreground mb-1">Username</Label>
                          <Input
                            type="text"
                            name="username"
                            value={registerForm.username}
                            onChange={handleRegisterInputChange}
                          />
                        </div>
                        <div>
                          <Label className="block text-sm font-medium text-foreground mb-1">Password</Label>
                          <Input
                            type="password"
                            name="password"
                            value={registerForm.password}
                            onChange={handleRegisterInputChange}
                          />
                        </div>
                        <div>
                          <Label className="block text-sm font-medium text-foreground mb-1">Email</Label>
                          <Input
                            type="email"
                            name="email"
                            value={registerForm.email}
                            onChange={handleRegisterInputChange}
                          />
                        </div>
                        <div>
                          <Label className="block text-sm font-medium text-foreground mb-1">Course</Label>
                          <Input
                            type="text"
                            name="course"
                            value={registerForm.course}
                            onChange={handleRegisterInputChange}
                          />
                        </div>
                        <div>
                          <Label className="block text-sm font-medium text-foreground mb-1">Semester</Label>
                          <Input
                            type="text"
                            name="semester"
                            value={registerForm.semester}
                            onChange={handleRegisterInputChange}
                          />
                        </div>
                        <Button
                          className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-md transition-colors mt-4"
                          onClick={handleRegisterStudent}
                        >
                          Register
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
