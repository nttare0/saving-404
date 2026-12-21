import type jsPDF from "jspdf"
import {
  type Circle,
  type Workspace,
  loanStatus,
} from "@/lib/data"
import {
  budgetTotals,
  circleMemberTotals,
  circleStats,
  loanRows,
  signedVaultAmount,
  vaultSummary,
  workspaceTotals,
} from "@/lib/analytics"
import { formatDate, formatMoney, formatPercent } from "@/lib/format"

export type PdfScope = { kind: "personal" } | { kind: "circle"; circleId: string }

export type PdfSectionId =
  | "summary"
  | "profile"
  | "goals"
  | "savings"
  | "budget"
  | "loans"
  | "group"
  | "members"
  | "contributions"
  | "payouts"

export type PdfSectionOption = {
  id: PdfSectionId
  label: string
  description: string
}

export type BackupPdfOptions = {
  workspace: Workspace
  scope: PdfScope
  sections: PdfSectionId[]
  preparedBy: string
  preparedFor: string
}

export type BackupPdfResult = {
  blob: Blob
  fileName: string
  title: string
  pages: number
}

const PERSONAL_DEFAULT_SECTIONS: PdfSectionId[] = [
  "summary",
  "profile",
  "goals",
  "savings",
  "budget",
  "group",
]

const CIRCLE_DEFAULT_SECTIONS: PdfSectionId[] = [
  "summary",
  "members",
  "contributions",
  "payouts",
  "loans",
]

export function defaultPdfSections(scope: PdfScope): PdfSectionId[] {
  return scope.kind === "personal" ? [...PERSONAL_DEFAULT_SECTIONS] : [...CIRCLE_DEFAULT_SECTIONS]
}

export function pdfSubject(workspace: Workspace, scope: PdfScope) {
  if (scope.kind === "circle") {
    const circle = workspace.circles.find((item) => item.id === scope.circleId)
    if (circle) {
      const code = circle.sharedJoinCode?.trim().toUpperCase() ?? ""
      const base = appBaseUrl()
      return {
        name: circle.name,
        kind: "Group savings" as const,
        statementTitle: "Group savings statement",
        detail: `${circle.cadence === "weekly" ? "Weekly" : "Monthly"} circle · ${circle.memberIds.length} members`,
        shareUrl: code ? `${base}/join/${code}` : `${base}/circles/${circle.id}`,
        qrLabel: code ? "Scan to join this group" : "Scan to open Saving 404",
        joinCode: code || null,
      }
    }
  }

  const name = workspace.profile.name.trim() || "Saving 404 member"
  return {
    name,
    kind: "Personal savings" as const,
    statementTitle: "Personal savings statement",
    detail: workspace.profile.role || "Personal saver",
    shareUrl: `${appBaseUrl()}/`,
    qrLabel: "Scan to open Saving 404",
    joinCode: null,
  }
}

export function pdfSectionOptions(workspace: Workspace, scope: PdfScope): PdfSectionOption[] {
  if (scope.kind === "circle") {
    const circle = workspace.circles.find((item) => item.id === scope.circleId)
    if (circle) {
      const contributions = workspace.contributions.filter((item) => item.circleId === circle.id)
      const payouts = workspace.payouts.filter((item) => item.circleId === circle.id)
      const loans = workspace.loans.filter((item) => item.circleId === circle.id)
      const stats = circleStats(workspace, circle)
      return [
        {
          id: "summary",
          label: "Circle summary",
          description: `Balance, expected and next payout`,
        },
        {
          id: "members",
          label: "Members",
          description: `${circle.memberIds.length} members · ${formatMoney(stats.arrears)} in arrears`,
        },
        {
          id: "contributions",
          label: "Contributions",
          description: `${contributions.length} ${contributions.length === 1 ? "entry" : "entries"}`,
        },
        {
          id: "payouts",
          label: "Payouts",
          description: `${payouts.length} ${payouts.length === 1 ? "payout" : "payouts"} recorded`,
        },
        {
          id: "loans",
          label: "Circle loans",
          description: `${loans.length} ${loans.length === 1 ? "loan" : "loans"}`,
        },
      ]
    }
  }

  const goalsSaved = workspace.goals.reduce((total, goal) => total + goal.saved, 0)
  return [
    {
      id: "summary",
      label: "Summary",
      description: `${formatMoney(goalsSaved)} saved across ${workspace.goals.length} goals`,
    },
    {
      id: "profile",
      label: "Your details",
      description: "Name, email and phone",
    },
    {
      id: "goals",
      label: "Savings goals",
      description: `${workspace.goals.length} ${workspace.goals.length === 1 ? "goal" : "goals"}`,
    },
    {
      id: "savings",
      label: "Savings activity",
      description: `${workspace.vaultLog.length} ${workspace.vaultLog.length === 1 ? "entry" : "entries"}`,
    },
    {
      id: "budget",
      label: "Budget & spending",
      description: `${workspace.budget.categories.length} categories · ${workspace.expenses.length} expenses`,
    },
    {
      id: "group",
      label: "Group saving",
      description: `${workspace.circles.length} ${workspace.circles.length === 1 ? "circle" : "circles"} · ${workspace.loans.length} ${workspace.loans.length === 1 ? "loan" : "loans"}`,
    },
  ]
}

type JsPDFConstructor = new (options?: {
  unit?: string
  format?: string
  compress?: boolean
}) => jsPDF

function resolveJsPDFConstructor(mod: unknown): JsPDFConstructor {
  const record = (mod ?? {}) as Record<string, unknown>
  const direct = record.default ?? record.jsPDF ?? mod
  if (typeof direct === "function") return direct as JsPDFConstructor
  const inner = (direct ?? {}) as Record<string, unknown>
  const nested = inner.default ?? inner.jsPDF
  if (typeof nested === "function") return nested as JsPDFConstructor
  throw new Error("PDF engine could not be loaded")
}

export async function createBackupPdf(options: BackupPdfOptions): Promise<BackupPdfResult> {
  const { workspace, scope, sections, preparedBy, preparedFor } = options
  const [jspdfModule, QRCode] = await Promise.all([import("jspdf"), import("qrcode")])
  const JsPDF = resolveJsPDFConstructor(jspdfModule)
  const doc = new JsPDF({ unit: "mm", format: "a4", compress: true })
  const subject = pdfSubject(workspace, scope)
  const selected = new Set(sections)
  const circle = scope.kind === "circle" ? workspace.circles.find((item) => item.id === scope.circleId) : undefined
  const qr = await QRCode.toDataURL(subject.shareUrl, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 640,
    color: { dark: "#041f13", light: "#ffffff" },
  })

  const title = `Saving 404 · ${preparedFor}`
  doc.setProperties({
    title,
    subject: subject.statementTitle,
    author: preparedBy,
    creator: "Saving 404",
  })

  const pdf = new PdfWriter(doc, {
    preparedBy,
    preparedFor,
    statementTitle: subject.statementTitle,
    subjectDetail: subject.detail,
    qrLabel: subject.qrLabel,
    joinCode: subject.joinCode,
    qrDataUrl: qr,
    shareHost: appHost(),
  })
  pdf.begin()

  if (selected.has("summary")) {
    if (circle) writeCircleSummary(pdf, workspace, circle)
    else writePersonalSummary(pdf, workspace)
  }

  if (selected.has("profile")) writeProfile(pdf, workspace)
  if (selected.has("goals")) writeGoals(pdf, workspace)
  if (selected.has("savings")) writeSavings(pdf, workspace)
  if (selected.has("budget")) writeBudget(pdf, workspace)
  if (circle && selected.has("members")) writeMembers(pdf, workspace, circle)
  if (circle && selected.has("contributions")) writeContributions(pdf, workspace, circle)
  if (circle && selected.has("payouts")) writePayouts(pdf, workspace, circle)
  if (circle && selected.has("loans")) writeLoans(pdf, workspace, circle)
  if (!circle && selected.has("group")) writeGroupSaving(pdf, workspace)

  pdf.finish()
  const blob = doc.output("blob")
  const namePart = preparedFor
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 48)
  const datePart = new Date().toISOString().slice(0, 10)
  const fileName = `Saving-404-${scope.kind === "circle" ? "group" : "personal"}-${namePart || "statement"}-${datePart}.pdf`

  return { blob, fileName, title, pages: doc.getNumberOfPages() }
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function appBaseUrl() {
  if (typeof window === "undefined") return "https://saving-404.vercel.app"
  return window.location.origin
}

function appHost() {
  try {
    return new URL(appBaseUrl()).host
  } catch {
    return "saving-404.vercel.app"
  }
}

type RGB = [number, number, number]

const PAGE_W = 210
const PAGE_H = 297
const MARGIN = 16
const CONTENT_W = PAGE_W - MARGIN * 2
const BOTTOM = PAGE_H - 22
const INK: RGB = [23, 23, 23]
const MUTED: RGB = [107, 107, 107]
const MUTED_SOFT: RGB = [128, 128, 128]
const LINE: RGB = [229, 229, 229]
const SURFACE: RGB = [246, 246, 246]
const SURFACE_DARK: RGB = [240, 240, 240]
const GREEN: RGB = [0, 168, 107]
const GREEN_INK: RGB = [13, 122, 84]
const WHITE: RGB = [255, 255, 255]

type Column = {
  label: string
  width: number
  align?: "left" | "right"
}

type TableRow = {
  cells: string[]
  emphasis?: boolean
}

class PdfWriter {
  doc: jsPDF
  y = 0
  preparedBy: string
  preparedFor: string
  statementTitle: string
  subjectDetail: string
  qrLabel: string
  joinCode: string | null
  qrDataUrl: string
  shareHost: string

  constructor(
    doc: jsPDF,
    meta: {
      preparedBy: string
      preparedFor: string
      statementTitle: string
      subjectDetail: string
      qrLabel: string
      joinCode: string | null
      qrDataUrl: string
      shareHost: string
    },
  ) {
    this.doc = doc
    this.preparedBy = meta.preparedBy
    this.preparedFor = meta.preparedFor
    this.statementTitle = meta.statementTitle
    this.subjectDetail = meta.subjectDetail
    this.qrLabel = meta.qrLabel
    this.joinCode = meta.joinCode
    this.qrDataUrl = meta.qrDataUrl
    this.shareHost = meta.shareHost
  }

  begin() {
    const doc = this.doc
    doc.setFillColor(...GREEN)
    doc.roundedRect(MARGIN, 13.5, 8.5, 8.5, 1.8, 1.8, "F")
    setFont(doc, 8, "bold", [4, 31, 19])
    doc.text("S", MARGIN + 3.1, 19.3)

    setFont(doc, 11, "bold", INK)
    doc.text("Saving 404", MARGIN + 12.5, 18.2)
    setFont(doc, 7.2, "normal", MUTED)
    doc.text("Personal savings and group circles", MARGIN + 12.5, 22.4)

    const qrX = PAGE_W - MARGIN - 25
    doc.setFillColor(...WHITE)
    doc.setDrawColor(...LINE)
    doc.setLineWidth(0.25)
    doc.roundedRect(qrX - 1.2, 11.3, 27.4, 27.4, 1.6, 1.6, "FD")
    doc.addImage(this.qrDataUrl, "PNG", qrX, 12.5, 25, 25)
    setFont(doc, 5.7, "normal", MUTED)
    doc.text(pdfText(this.qrLabel), qrX + 12.5, 42.4, { align: "center" })
    if (this.joinCode) {
      setFont(doc, 5.4, "bold", GREEN_INK)
      doc.text(`JOIN ${pdfText(this.joinCode)}`, qrX + 12.5, 45.4, { align: "center" })
    }

    this.y = 51
    setFont(doc, 6.8, "bold", GREEN_INK)
    doc.text(pdfText(this.statementTitle.toUpperCase()), MARGIN, this.y)
    this.y += 8

    setFont(doc, 20, "bold", INK)
    const subjectLines = doc.splitTextToSize(pdfText(this.preparedFor), CONTENT_W - 4)
    doc.text(subjectLines, MARGIN, this.y)
    this.y += subjectLines.length * 7.2

    setFont(doc, 8.4, "normal", MUTED)
    doc.text(pdfText(`Prepared by ${this.preparedBy}  ·  ${this.subjectDetail}`), MARGIN, this.y)
    this.y += 5
    doc.text(
      pdfText(`Generated ${formatDate(new Date(), "long")}  ·  ${this.shareHost}`),
      MARGIN,
      this.y,
    )
    this.y += 7.5
    line(doc, MARGIN, this.y, PAGE_W - MARGIN, this.y, LINE, 0.25)
    this.y += 7
  }

  heading(label: string) {
    this.ensure(16)
    const doc = this.doc
    this.y += 2.5
    doc.setFillColor(...GREEN)
    doc.rect(MARGIN, this.y - 3.2, 1.7, 4.1, "F")
    setFont(doc, 9.8, "bold", INK)
    doc.text(pdfText(label), MARGIN + 4.2, this.y)
    this.y += 5.2
  }

  subheading(label: string) {
    this.ensure(12)
    this.y += 2.4
    setFont(this.doc, 7.2, "bold", GREEN_INK)
    this.doc.text(pdfText(label.toUpperCase()), MARGIN, this.y)
    this.y += 4.8
  }

  paragraph(value: string) {
    const doc = this.doc
    setFont(doc, 8.1, "normal", MUTED)
    const lines = doc.splitTextToSize(pdfText(value), CONTENT_W)
    this.ensure(lines.length * 4 + 2)
    doc.text(lines, MARGIN, this.y)
    this.y += lines.length * 4 + 2.5
  }

  empty(value: string) {
    this.ensure(10)
    setFont(this.doc, 8.1, "normal", MUTED_SOFT)
    this.doc.text(pdfText(value), MARGIN, this.y + 2)
    this.y += 8
  }

  stats(items: { label: string; value: string; note?: string }[], columns = 3) {
    const doc = this.doc
    const gap = 3.5
    const width = (CONTENT_W - gap * (columns - 1)) / columns
    const height = 18
    items.forEach((item, index) => {
      if (index % columns === 0) this.ensure(height + 3.5)
      const column = index % columns
      const x = MARGIN + column * (width + gap)
      doc.setFillColor(...SURFACE)
      doc.roundedRect(x, this.y, width, height, 2, 2, "F")
      setFont(doc, 6.2, "bold", MUTED)
      doc.text(pdfText(item.label.toUpperCase()), x + 3.5, this.y + 5.2)
      setFont(doc, 9.4, "bold", INK)
      doc.text(pdfText(item.value), x + 3.5, this.y + 11.1)
      if (item.note) {
        setFont(doc, 6.4, "normal", MUTED)
        doc.text(pdfText(item.note), x + 3.5, this.y + 15)
      }
      if (column === columns - 1 || index === items.length - 1) this.y += height + 3.5
    })
    this.y += 1
  }

  progress(value: number, label: string) {
    this.ensure(10)
    const doc = this.doc
    const width = CONTENT_W
    doc.setFillColor(...SURFACE_DARK)
    doc.roundedRect(MARGIN, this.y, width, 2.2, 1.1, 1.1, "F")
    doc.setFillColor(...GREEN)
    doc.roundedRect(MARGIN, this.y, Math.max(1, (width * Math.min(100, Math.max(0, value))) / 100), 2.2, 1.1, 1.1, "F")
    setFont(doc, 7.2, "normal", MUTED)
    doc.text(pdfText(label), MARGIN, this.y + 6.4)
    this.y += 9
  }

  table(columns: Column[], rows: TableRow[], emptyLabel = "Nothing recorded yet.") {
    if (rows.length === 0) {
      this.empty(emptyLabel)
      return
    }
    const doc = this.doc
    const total = columns.reduce((sum, column) => sum + column.width, 0)
    const widths = columns.map((column) => (column.width / total) * CONTENT_W)
    const xs: number[] = []
    let cursor = MARGIN
    for (const width of widths) {
      xs.push(cursor)
      cursor += width
    }

    const drawHeader = () => {
      this.ensure(11)
      doc.setFillColor(...SURFACE)
      doc.rect(MARGIN, this.y, CONTENT_W, 7.2, "F")
      setFont(doc, 6.1, "bold", MUTED)
      columns.forEach((column, index) => {
        const x = column.align === "right" ? xs[index] + widths[index] - 2 : xs[index] + 2
        doc.text(pdfText(column.label.toUpperCase()), x, this.y + 4.9, {
          align: column.align === "right" ? "right" : "left",
        })
      })
      this.y += 7.2
    }

    drawHeader()
    for (const row of rows) {
      const wrapped = row.cells.map((cell, index) =>
        doc.splitTextToSize(pdfText(cell), widths[index] - 4) as string[],
      )
      const lineCount = Math.max(1, ...wrapped.map((lines) => lines.length))
      const height = Math.max(7.5, lineCount * 3.35 + 3.2)
      if (this.y + height > BOTTOM) {
        this.addPage()
        drawHeader()
      }
      setFont(doc, 7.45, row.emphasis ? "bold" : "normal", row.emphasis ? INK : INK)
      wrapped.forEach((lines, index) => {
        const column = columns[index]
        const x = column.align === "right" ? xs[index] + widths[index] - 2 : xs[index] + 2
        lines.forEach((cellLine, lineIndex) => {
          doc.text(cellLine, x, this.y + 4.8 + lineIndex * 3.35, {
            align: column.align === "right" ? "right" : "left",
          })
        })
      })
      this.y += height
      line(doc, MARGIN, this.y, PAGE_W - MARGIN, this.y, LINE, 0.18)
    }
    this.y += 3
  }

  addPage() {
    this.doc.addPage()
    this.y = 16
    const doc = this.doc
    setFont(doc, 6.8, "bold", MUTED)
    doc.text(pdfText(`SAVING 404  ·  ${this.preparedFor}`), MARGIN, this.y)
    this.y += 3
    line(doc, MARGIN, this.y, PAGE_W - MARGIN, this.y, LINE, 0.2)
    this.y += 7
  }

  ensure(height: number) {
    if (this.y + height > BOTTOM) this.addPage()
  }

  finish() {
    const doc = this.doc
    const pages = doc.getNumberOfPages()
    for (let page = 1; page <= pages; page += 1) {
      doc.setPage(page)
      line(doc, MARGIN, PAGE_H - 15, PAGE_W - MARGIN, PAGE_H - 15, LINE, 0.2)
      setFont(doc, 6.6, "normal", MUTED)
      doc.text(`Saving 404  ·  ${this.shareHost}`, MARGIN, PAGE_H - 10.4)
      doc.text(`Page ${page} of ${pages}`, PAGE_W - MARGIN, PAGE_H - 10.4, { align: "right" })
    }
  }
}

function writePersonalSummary(pdf: PdfWriter, workspace: Workspace) {
  const totals = workspaceTotals(workspace)
  const vault = vaultSummary(workspace)
  const budget = budgetTotals(
    workspace.budget.categories,
    workspace.budget.monthlyIncome,
    workspace.budget.savingsTarget,
  )
  const groupLoans = loanRows(workspace.loans)
  const outstanding = groupLoans.reduce((total, loan) => total + loan.outstanding, 0)

  pdf.heading("Summary")
  pdf.stats([
    { label: "Personal saved", value: formatMoney(totals.personal) },
    { label: "Goals", value: `${workspace.goals.length}`, note: `${vault.completed} completed` },
    {
      label: "Monthly income",
      value: formatMoney(workspace.budget.monthlyIncome),
      note: `${formatMoney(budget.spent)} spent`,
    },
    {
      label: "Budget remaining",
      value: formatMoney(budget.remaining),
      note: workspace.budget.framework,
    },
    {
      label: "Group savings",
      value: formatMoney(totals.circleTotal),
      note: `${workspace.circles.length} circles`,
    },
    {
      label: "Outstanding loans",
      value: formatMoney(outstanding),
      note: `${groupLoans.filter((loan) => loan.status !== "settled").length} active`,
    },
  ])
  if (vault.target > 0) {
    pdf.progress(vault.progress, `${formatPercent(vault.progress)} of ${formatMoney(vault.target)} in goal targets`)
  }
}

function writeProfile(pdf: PdfWriter, workspace: Workspace) {
  const profile = workspace.profile
  pdf.heading("Your details")
  pdf.stats(
    [
      { label: "Name", value: profile.name || "Not set" },
      { label: "Role", value: profile.role || "Personal saver" },
      { label: "Email", value: profile.email || "Not set" },
      { label: "Phone", value: profile.phone || "Not set" },
    ],
    2,
  )
  pdf.paragraph(
    "These contact details come from this workspace. Only share this page with people you trust.",
  )
}

function writeGoals(pdf: PdfWriter, workspace: Workspace) {
  pdf.heading("Savings goals")
  pdf.table(
    [
      { label: "Goal", width: 33 },
      { label: "Target", width: 19, align: "right" },
      { label: "Saved", width: 19, align: "right" },
      { label: "Progress", width: 14, align: "right" },
      { label: "Deadline", width: 17, align: "right" },
    ],
    workspace.goals.map((goal) => ({
      cells: [
        goal.name,
        formatMoney(goal.target),
        formatMoney(goal.saved),
        formatPercent(goal.target > 0 ? (goal.saved / goal.target) * 100 : 0),
        formatDate(goal.deadline, "long"),
      ],
    })),
    "No savings goals recorded yet.",
  )
  if (workspace.goals.length > 0) {
    const target = workspace.goals.reduce((total, goal) => total + goal.target, 0)
    const saved = workspace.goals.reduce((total, goal) => total + goal.saved, 0)
    pdf.paragraph(`Total: ${formatMoney(saved)} saved of ${formatMoney(target)} in targets.`)
  }
}

function writeSavings(pdf: PdfWriter, workspace: Workspace) {
  pdf.heading("Savings activity")
  const goalNames = new Map(workspace.goals.map((goal) => [goal.id, goal.name]))
  const sourceLabels: Record<string, string> = {
    "top-up": "Deposit",
    "auto-save": "Auto-save",
    "round-up": "Round-up",
    withdrawal: "Withdrawal",
  }
  const entries = [...workspace.vaultLog].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  )
  pdf.table(
    [
      { label: "Date", width: 17 },
      { label: "Goal", width: 35 },
      { label: "Source", width: 22 },
      { label: "Amount", width: 24, align: "right" },
    ],
    entries.map((entry) => ({
      cells: [
        formatDate(entry.date, "long"),
        goalNames.get(entry.goalId) ?? "Personal savings",
        sourceLabels[entry.source] ?? entry.source,
        formatMoney(signedVaultAmount(entry), { signed: true }),
      ],
    })),
    "No savings activity recorded yet.",
  )
}

function writeBudget(pdf: PdfWriter, workspace: Workspace) {
  const budget = workspace.budget
  const totals = budgetTotals(budget.categories, budget.monthlyIncome, budget.savingsTarget)
  pdf.heading("Budget & spending")
  pdf.stats(
    [
      { label: "Monthly income", value: formatMoney(budget.monthlyIncome) },
      { label: "Savings target", value: formatMoney(budget.savingsTarget) },
      { label: "Spent", value: formatMoney(totals.spent) },
      { label: "Remaining", value: formatMoney(totals.remaining), note: budget.framework },
      { label: "Unallocated", value: formatMoney(totals.unallocated), note: budget.rolloverMode },
      { label: "Overspent", value: formatMoney(totals.overspent) },
    ],
    3,
  )

  pdf.heading("Categories")
  pdf.table(
    [
      { label: "Category", width: 34 },
      { label: "Bucket", width: 18 },
      { label: "Budget", width: 18, align: "right" },
      { label: "Spent", width: 18, align: "right" },
      { label: "Remaining", width: 19, align: "right" },
    ],
    budget.categories.map((category) => ({
      cells: [
        category.name,
        category.bucket,
        formatMoney(category.cap + (category.rolloverFrom ?? 0)),
        formatMoney(category.spent),
        formatMoney(category.cap + (category.rolloverFrom ?? 0) - category.spent),
      ],
    })),
    "No budget categories yet.",
  )

  pdf.heading("Expenses")
  const categoryNames = new Map(budget.categories.map((category) => [category.id, category.name]))
  const expenses = [...workspace.expenses].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  )
  pdf.table(
    [
      { label: "Date", width: 16 },
      { label: "Category", width: 24 },
      { label: "Note", width: 42 },
      { label: "Amount", width: 18, align: "right" },
    ],
    expenses.map((expense) => ({
      cells: [
        formatDate(expense.date, "long"),
        categoryNames.get(expense.categoryId) ?? "Uncategorized",
        expense.note || "Expense",
        formatMoney(expense.amount),
      ],
    })),
    "No expenses recorded yet.",
  )
}

function writeLoans(pdf: PdfWriter, workspace: Workspace, circle: Circle) {
  pdf.heading("Circle loans")
  const loans = loanRows(workspace.loans.filter((loan) => loan.circleId === circle.id))
  pdf.table(
    [
      { label: "Borrower", width: 22 },
      { label: "Purpose", width: 30 },
      { label: "Principal", width: 16, align: "right" },
      { label: "Outstanding", width: 17, align: "right" },
      { label: "Due", width: 16, align: "right" },
      { label: "Status", width: 12, align: "right" },
    ],
    loans.map((loan) => ({
      cells: [
        loan.borrowerName,
        loan.purpose,
        formatMoney(loan.principal),
        formatMoney(loan.outstanding),
        formatDate(loan.dueAt, "long"),
        loanStatus(loan),
      ],
    })),
    "No loans recorded for this circle.",
  )
}

/** Personal statement: circles and their loans kept together in one group block. */
function writeGroupSaving(pdf: PdfWriter, workspace: Workspace) {
  pdf.heading("Group saving")
  pdf.paragraph(
    "Circles you save with, and the loans recorded against them. Lending always comes from a circle, never from personal savings.",
  )

  pdf.subheading("Circles")
  const circles = workspace.circles.map((circle) => circleStats(workspace, circle))
  pdf.table(
    [
      { label: "Circle", width: 34 },
      { label: "Members", width: 20, align: "right" },
      { label: "Contribution", width: 30, align: "right" },
      { label: "Collected", width: 26, align: "right" },
      { label: "Next payout", width: 26, align: "right" },
      { label: "Progress", width: 20, align: "right" },
    ],
    circles.map((item) => ({
      cells: [
        item.circle.name,
        `${item.paidMembers}/${item.memberCount} paid`,
        `${formatMoney(item.circle.contribution)} ${item.circle.cadence === "weekly" ? "weekly" : "monthly"}`,
        formatMoney(item.totalContributed),
        item.nextPayout ? formatDate(item.nextPayout.date, "short") : "-",
        `${Math.round(item.progress)}%`,
      ],
    })),
    "No circles joined yet.",
  )

  pdf.subheading("Loans")
  const loans = loanRows(workspace.loans)
  pdf.table(
    [
      { label: "Borrower", width: 20 },
      { label: "Circle", width: 24 },
      { label: "Purpose", width: 26 },
      { label: "Principal", width: 16, align: "right" },
      { label: "Outstanding", width: 17, align: "right" },
      { label: "Due", width: 16, align: "right" },
      { label: "Status", width: 12, align: "right" },
    ],
    loans.map((loan) => {
      const circle = workspace.circles.find((item) => item.id === loan.circleId)
      return {
        cells: [
          loan.borrowerName,
          circle?.name ?? "-",
          loan.purpose,
          formatMoney(loan.principal),
          formatMoney(loan.outstanding),
          formatDate(loan.dueAt, "long"),
          loanStatus(loan),
        ],
      }
    }),
    "No group loans recorded.",
  )
}

function writeCircleSummary(pdf: PdfWriter, workspace: Workspace, circle: Circle) {
  const stats = circleStats(workspace, circle)
  const nextMember = workspace.members.find((member) => member.id === circle.nextPayout.memberId)
  const payouts = workspace.payouts.filter((payout) => payout.circleId === circle.id)
  const loans = loanRows(workspace.loans.filter((loan) => loan.circleId === circle.id))

  pdf.heading("Circle summary")
  if (circle.purpose) pdf.paragraph(circle.purpose)
  pdf.stats([
    { label: "Collected", value: formatMoney(stats.totalContributed) },
    {
      label: "Expected by now",
      value: formatMoney(stats.expected),
      note: `${formatPercent(stats.progress)} collected`,
    },
    { label: "Arrears", value: formatMoney(stats.arrears) },
    {
      label: "Members fully paid",
      value: `${stats.paidMembers} of ${stats.memberCount}`,
      note: circle.cadence === "weekly" ? "Weekly circle" : "Monthly circle",
    },
    {
      label: "Next payout",
      value: nextMember?.name ?? "Not set",
      note: formatDate(circle.nextPayout.date, "long"),
    },
    {
      label: "Outstanding loans",
      value: formatMoney(loans.reduce((total, loan) => total + loan.outstanding, 0)),
      note: `${payouts.length} payouts recorded`,
    },
  ])
  pdf.progress(stats.progress, `${formatPercent(stats.progress)} of ${formatMoney(stats.expected)} expected`)
  pdf.paragraph(
    `Contribution: ${formatMoney(circle.contribution)} per member, ${circle.cadence}. Meeting: ${circle.meeting || "Not set"}.`,
  )
}

function writeMembers(pdf: PdfWriter, workspace: Workspace, circle: Circle) {
  const memberDetails = new Map(workspace.members.map((member) => [member.id, member]))
  const totals = circleMemberTotals(workspace, circle)
  pdf.heading("Members")
  pdf.table(
    [
      { label: "Member", width: 26 },
      { label: "Phone", width: 20 },
      { label: "Paid", width: 17, align: "right" },
      { label: "Target", width: 17, align: "right" },
      { label: "Arrears", width: 15, align: "right" },
      { label: "Status", width: 15, align: "right" },
    ],
    totals.map((item) => ({
      cells: [
        item.name,
        memberDetails.get(item.memberId)?.phone || "Not set",
        formatMoney(item.paid),
        formatMoney(item.target),
        formatMoney(item.arrears),
        item.status,
      ],
    })),
    "No members recorded for this circle.",
  )
}

function writeContributions(pdf: PdfWriter, workspace: Workspace, circle: Circle) {
  const memberNames = new Map(workspace.members.map((member) => [member.id, member.name]))
  const cycleLabels = new Map(circle.cycles.map((cycle) => [cycle.key, cycle.label]))
  const entries = workspace.contributions
    .filter((entry) => entry.circleId === circle.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  pdf.heading("Contributions")
  pdf.table(
    [
      { label: "Date", width: 16 },
      { label: "Member", width: 25 },
      { label: "Cycle", width: 25 },
      { label: "Method", width: 19 },
      { label: "Amount", width: 17, align: "right" },
    ],
    entries.map((entry) => ({
      cells: [
        formatDate(entry.date, "long"),
        memberNames.get(entry.memberId) ?? "Unknown member",
        cycleLabels.get(entry.cycleKey) ?? entry.cycleKey,
        entry.method,
        formatMoney(entry.amount),
      ],
    })),
    "No contributions recorded for this circle.",
  )
}

function writePayouts(pdf: PdfWriter, workspace: Workspace, circle: Circle) {
  const memberNames = new Map(workspace.members.map((member) => [member.id, member.name]))
  const payouts = workspace.payouts
    .filter((payout) => payout.circleId === circle.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  pdf.heading("Payouts")
  pdf.table(
    [
      { label: "Date", width: 24 },
      { label: "Received by", width: 40 },
      { label: "Amount", width: 24, align: "right" },
    ],
    payouts.map((payout) => ({
      cells: [
        formatDate(payout.date, "long"),
        memberNames.get(payout.memberId) ?? "Unknown member",
        formatMoney(payout.amount),
      ],
    })),
    "No payouts recorded for this circle.",
  )
}

function pdfText(value: string) {
  return value
    .replace(/[−–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/·/g, "|")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "?")
    .replace(/\s+/g, " ")
    .trim()
}

function setFont(doc: jsPDF, size: number, weight: "normal" | "bold", color: RGB) {
  doc.setFont("helvetica", weight)
  doc.setFontSize(size)
  doc.setTextColor(...color)
}

function line(doc: jsPDF, x1: number, y1: number, x2: number, y2: number, color: RGB, width: number) {
  doc.setDrawColor(...color)
  doc.setLineWidth(width)
  doc.line(x1, y1, x2, y2)
}
