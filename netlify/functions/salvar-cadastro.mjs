import { getStore } from '@netlify/blobs'
import XLSX from 'xlsx'

const STORE_NAME = 'cadastros'
const FILE_KEY = 'cadastros.xlsx'
const SHEET_NAME = 'Cadastros'

const jsonResponse = (payload, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })

const normalizeEmail = (email) => email.trim().toLowerCase()

const readWorkbookRows = (buffer) => {
  const workbook = XLSX.read(buffer, { type: 'buffer' })
  const worksheet = workbook.Sheets[SHEET_NAME] || workbook.Sheets[workbook.SheetNames[0]]
  const rows = worksheet ? XLSX.utils.sheet_to_json(worksheet, { defval: '' }) : []
  return { workbook, rows }
}

const createWorkbook = (rows) => {
  const workbook = XLSX.utils.book_new()
  const worksheet = XLSX.utils.json_to_sheet(rows)
  XLSX.utils.book_append_sheet(workbook, worksheet, SHEET_NAME)
  return workbook
}

export default async (req) => {
  if (req.method !== 'POST') {
    return jsonResponse({ status: 'erro', message: 'Metodo nao permitido' }, 405)
  }

  try {
    const formData = await req.formData()
    const fullName = String(formData.get('full_name') || '').trim()
    const whatsapp = String(formData.get('whatsapp') || '').trim()
    const email = String(formData.get('email') || '').trim()

    if (!fullName || !whatsapp || !email) {
      return jsonResponse({ status: 'erro', message: 'Dados invalidos' }, 400)
    }

    const store = getStore({ name: STORE_NAME, consistency: 'strong' })
    const fileData = await store.get(FILE_KEY, { type: 'arrayBuffer' })

    let rows = []
    let workbook = null

    if (fileData) {
      const parsed = readWorkbookRows(Buffer.from(fileData))
      workbook = parsed.workbook
      rows = parsed.rows
    }

    const isDuplicate = rows.some((row) => normalizeEmail(String(row.email || '')) === normalizeEmail(email))
    if (isDuplicate) {
      return jsonResponse({
        status: 'duplicado',
        message: 'Email já cadastrado! Use outro email para se cadastrar.',
      })
    }

    rows.push({
      nome_completo: fullName,
      whatsapp,
      email,
    })

    if (!workbook) {
      workbook = createWorkbook(rows)
    } else {
      const worksheet = XLSX.utils.json_to_sheet(rows)
      workbook.Sheets[SHEET_NAME] = worksheet
      if (!workbook.SheetNames.includes(SHEET_NAME)) {
        workbook.SheetNames.push(SHEET_NAME)
      }
    }

    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    await store.set(FILE_KEY, excelBuffer)

    return jsonResponse({ status: 'sucesso', message: 'Cadastro realizado!' })
  } catch {
    return jsonResponse({ status: 'erro', message: 'erro não foi possível completar esta ação' }, 503)
  }
}
