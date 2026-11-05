"use client"

import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/ui/page-header"
import { Download, Info, Plus } from "lucide-react"

/**
 * Bulk CSV import is NOT wired to the backend yet (there is no import
 * endpoint). This page used to simulate an upload with a timer, announce
 * "File uploaded successfully! Processing alerts…" and list two invented
 * batches under "Recent Uploads" — so a file "uploaded" here silently went
 * nowhere. Until an endpoint exists it says so plainly and keeps only what
 * genuinely works: the template and the column rules.
 */
export default function UploadPage() {
  const downloadTemplate = () => {
    const csvContent = `Date,Call Time,Alert Reported Before,Name of Person Reporting,Number of Person Reporting,Status,Response,District,Subcounty,Village,Parish,Source of Alert,Case Alert Description,Case Name,Case Age,Case Sex,Name of Next of Kin,Next of Kin Phone Number,Narrative,Signs and Symptoms
2025-01-15,09:30,No,John Doe,0701234567,Pending,Immediate,Kampala,Central,Nakawa,St. Peters,VHT,Fever case,Jane Smith,25,Female,Mary Smith,0709876543,Patient reported high fever,Fever;Headache;General Weakness`

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "alert_template.csv"
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-2.5">
      <PageHeader
        title="Upload Alerts CSV"
        description="Prepare a batch of alerts in the standard column layout."
        actions={
          <Button onClick={downloadTemplate} variant="outline" size="sm" className="h-8 gap-1.5">
            <Download />
            Download Template
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-lg border surface-warning p-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden />
        <div className="min-w-0 text-sm">
          <p className="font-medium text-foreground">CSV import is not available yet.</p>
          <p className="mt-0.5 text-muted-foreground">
            Files cannot be imported from this page — nothing uploaded here would reach the register.
            Log each signal with Add Alert until bulk import is connected.
          </p>
          <Button asChild size="sm" className="mt-2 h-8 gap-1.5">
            <Link href="/add-alert">
              <Plus />
              Add Alert
            </Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Template rules</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>Start from the CSV template so the columns are in the expected order.</li>
            <li>Keep the column headers exactly as they are in the template.</li>
            <li>Save the file as CSV.</li>
          </ul>
          <div>
            <h3 className="font-medium text-foreground">Required fields</h3>
            <p className="mt-0.5 text-muted-foreground">
              Date, Call Time, Name of Person Reporting, Number of Person Reporting, District, Source of Alert,
              Case Name, Case Age, Case Sex
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
