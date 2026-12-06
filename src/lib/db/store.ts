import {
  User,
  Canteen,
  Transaction,
  MerchantSettlement,
  NotificationItem,
  TopUpRecord,
  ClassLeaderTopUpLog,
  ClassBilling,
  PayLaterConfig,
  StudentPayLaterRecord,
  StudentPayLaterStatus,
  PayLaterLog,
} from "@/types";
import bcrypt from "bcryptjs";

// Initial seed data with hashed password "password123" and admin "admin123"
const defaultPasswordHash = bcrypt.hashSync("password123", 10);
const adminPasswordHash = bcrypt.hashSync("admin123", 10);

const initialUsers: User[] = [
  {
    id: "usr-admin-1",
    fullName: "Admin Koperasi",
    email: "admin@kantinpay.sch.id",
    passwordHash: adminPasswordHash,
    role: "admin",
    whatsappNumber: "081234567890",
    balance: 0,
    status: "active",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "usr-stu-1",
    fullName: "Ahmad Rifai",
    email: "ahmad@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887701",
    studentId: "20241001",
    className: "XII SIJA 1",
    isClassLeader: true,
    balance: 85000,
    status: "active",
    createdAt: "2026-01-15T09:00:00Z",
    updatedAt: "2026-01-15T09:00:00Z",
  },
  {
    id: "usr-stu-2",
    fullName: "Nurul Hidayah",
    email: "nurul@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887702",
    studentId: "20241002",
    className: "XII SIJA 2",
    isClassLeader: true,
    balance: 120000,
    status: "active",
    createdAt: "2026-01-15T09:05:00Z",
    updatedAt: "2026-01-15T09:05:00Z",
  },
  {
    id: "usr-stu-3",
    fullName: "Dimas Pratama",
    email: "dimas@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887703",
    studentId: "20241003",
    className: "XI TKJ 1",
    balance: 45000,
    status: "active",
    createdAt: "2026-01-15T09:10:00Z",
    updatedAt: "2026-01-15T09:10:00Z",
  },
  {
    id: "usr-stu-4",
    fullName: "Siti Rahmawati",
    email: "siti@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887704",
    studentId: "20241004",
    className: "XI RPL 2",
    balance: 65000,
    status: "active",
    createdAt: "2026-01-16T08:30:00Z",
    updatedAt: "2026-01-16T08:30:00Z",
  },
  {
    id: "usr-stu-5",
    fullName: "Bagus Setiawan",
    email: "bagus@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887705",
    studentId: "20241005",
    className: "XII SIJA 1",
    balance: 15000,
    status: "active",
    createdAt: "2026-01-16T08:45:00Z",
    updatedAt: "2026-01-16T08:45:00Z",
  },
  {
    id: "usr-stu-5b",
    fullName: "Rudi Hartono",
    email: "rudi@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887721",
    studentId: "20241021",
    className: "XII SIJA 1",
    balance: 35000,
    status: "active",
    createdAt: "2026-01-16T08:50:00Z",
    updatedAt: "2026-01-16T08:50:00Z",
  },
  {
    id: "usr-stu-5c",
    fullName: "Indah Permata",
    email: "indah@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887722",
    studentId: "20241022",
    className: "XII SIJA 1",
    balance: 42000,
    status: "active",
    createdAt: "2026-01-16T08:55:00Z",
    updatedAt: "2026-01-16T08:55:00Z",
  },
  {
    id: "usr-stu-5d",
    fullName: "Ashraf Pratama",
    email: "ashraf@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887723",
    studentId: "20241023",
    className: "XII SIJA 1",
    isClassLeader: false,
    balance: 60000,
    status: "active",
    createdAt: "2026-01-16T09:00:00Z",
    updatedAt: "2026-01-16T09:00:00Z",
  },
  {
    id: "usr-stu-6",
    fullName: "Dewi Anggraini",
    email: "dewi@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887706",
    studentId: "20241006",
    className: "X DKV 1",
    balance: 95000,
    status: "active",
    createdAt: "2026-01-17T09:15:00Z",
    updatedAt: "2026-01-17T09:15:00Z",
  },
  {
    id: "usr-stu-7",
    fullName: "Fajar Maulana",
    email: "fajar@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887707",
    studentId: "20241007",
    className: "X TKJ 2",
    balance: 30000,
    status: "active",
    createdAt: "2026-01-17T09:30:00Z",
    updatedAt: "2026-01-17T09:30:00Z",
  },
  {
    id: "usr-stu-8",
    fullName: "Rina Kusuma",
    email: "rina@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887708",
    studentId: "20241008",
    className: "XII RPL 1",
    balance: 110000,
    status: "active",
    createdAt: "2026-01-18T10:00:00Z",
    updatedAt: "2026-01-18T10:00:00Z",
  },
  {
    id: "usr-stu-9",
    fullName: "Rizky Ramadhan",
    email: "rizky@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887709",
    studentId: "20241009",
    className: "XI SIJA 2",
    balance: 50000,
    status: "active",
    createdAt: "2026-01-18T10:15:00Z",
    updatedAt: "2026-01-18T10:15:00Z",
  },
  {
    id: "usr-stu-10",
    fullName: "Aditya Pratama",
    email: "aditya@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887710",
    studentId: "20241010",
    className: "X RPL 1",
    isClassLeader: true,
    balance: 75000,
    status: "active",
    createdAt: "2026-01-19T11:00:00Z",
    updatedAt: "2026-01-19T11:00:00Z",
  },
  // More students for X DKV 1
  {
    id: "usr-stu-11",
    fullName: "Budi Santoso",
    email: "budi.santoso@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887711",
    studentId: "20241011",
    className: "X DKV 1",
    isClassLeader: true,
    balance: 55000,
    status: "active",
    createdAt: "2026-01-19T11:05:00Z",
    updatedAt: "2026-01-19T11:05:00Z",
  },
  // More students for XI RPL 2
  {
    id: "usr-stu-12",
    fullName: "Citra Lestari",
    email: "citra@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887712",
    studentId: "20241012",
    className: "XI RPL 2",
    isClassLeader: true,
    balance: 68000,
    status: "active",
    createdAt: "2026-01-19T11:10:00Z",
    updatedAt: "2026-01-19T11:10:00Z",
  },
  // More students for XI TKJ 1
  {
    id: "usr-stu-13",
    fullName: "Eko Prasetyo",
    email: "eko@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887713",
    studentId: "20241013",
    className: "XI TKJ 1",
    isClassLeader: true,
    balance: 72000,
    status: "active",
    createdAt: "2026-01-19T11:15:00Z",
    updatedAt: "2026-01-19T11:15:00Z",
  },
  // More students for XI SIJA 2
  {
    id: "usr-stu-14",
    fullName: "Fitri Handayani",
    email: "fitri@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887714",
    studentId: "20241014",
    className: "XI SIJA 2",
    isClassLeader: true,
    balance: 83000,
    status: "active",
    createdAt: "2026-01-19T11:20:00Z",
    updatedAt: "2026-01-19T11:20:00Z",
  },
  // More students for XII RPL 1
  {
    id: "usr-stu-15",
    fullName: "Galih Ramadhan",
    email: "galih@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887715",
    studentId: "20241015",
    className: "XII RPL 1",
    isClassLeader: true,
    balance: 92000,
    status: "active",
    createdAt: "2026-01-19T11:25:00Z",
    updatedAt: "2026-01-19T11:25:00Z",
  },
  // More students for X TKJ 2
  {
    id: "usr-stu-16",
    fullName: "Hana Safitri",
    email: "hana@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887716",
    studentId: "20241016",
    className: "X TKJ 2",
    isClassLeader: true,
    balance: 48000,
    status: "active",
    createdAt: "2026-01-19T11:30:00Z",
    updatedAt: "2026-01-19T11:30:00Z",
  },
  // Additional students for XII SIJA 2
  {
    id: "usr-stu-17",
    fullName: "Ilham Maulana",
    email: "ilham@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887717",
    studentId: "20241017",
    className: "XII SIJA 2",
    balance: 61000,
    status: "active",
    createdAt: "2026-01-19T11:35:00Z",
    updatedAt: "2026-01-19T11:35:00Z",
  },
  {
    id: "usr-stu-18",
    fullName: "Joko Widodo",
    email: "joko.w@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887718",
    studentId: "20241018",
    className: "XII SIJA 2",
    balance: 73000,
    status: "active",
    createdAt: "2026-01-19T11:40:00Z",
    updatedAt: "2026-01-19T11:40:00Z",
  },
  // Additional students for X DKV 1
  {
    id: "usr-stu-19",
    fullName: "Kartika Sari",
    email: "kartika@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887719",
    studentId: "20241019",
    className: "X DKV 1",
    balance: 58000,
    status: "active",
    createdAt: "2026-01-19T11:45:00Z",
    updatedAt: "2026-01-19T11:45:00Z",
  },
  {
    id: "usr-stu-20",
    fullName: "Lina Marlina",
    email: "lina@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887720",
    studentId: "20241020",
    className: "X DKV 1",
    balance: 42000,
    status: "active",
    createdAt: "2026-01-19T11:50:00Z",
    updatedAt: "2026-01-19T11:50:00Z",
  },
  // Additional students for X RPL 1
  {
    id: "usr-stu-21",
    fullName: "Maya Putri",
    email: "maya@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887721",
    studentId: "20241021",
    className: "X RPL 1",
    balance: 65000,
    status: "active",
    createdAt: "2026-01-19T11:55:00Z",
    updatedAt: "2026-01-19T11:55:00Z",
  },
  {
    id: "usr-stu-22",
    fullName: "Nanda Pratama",
    email: "nanda@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887722",
    studentId: "20241022",
    className: "X RPL 1",
    balance: 52000,
    status: "active",
    createdAt: "2026-01-19T12:00:00Z",
    updatedAt: "2026-01-19T12:00:00Z",
  },
  // Additional students for X TKJ 2
  {
    id: "usr-stu-23",
    fullName: "Oscar Ramadhan",
    email: "oscar@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887723",
    studentId: "20241023",
    className: "X TKJ 2",
    balance: 38000,
    status: "active",
    createdAt: "2026-01-19T12:05:00Z",
    updatedAt: "2026-01-19T12:05:00Z",
  },
  {
    id: "usr-stu-24",
    fullName: "Putri Ayu",
    email: "putri.ayu@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887724",
    studentId: "20241024",
    className: "X TKJ 2",
    balance: 44000,
    status: "active",
    createdAt: "2026-01-19T12:10:00Z",
    updatedAt: "2026-01-19T12:10:00Z",
  },
  // Additional students for XI RPL 2
  {
    id: "usr-stu-25",
    fullName: "Qori Auliya",
    email: "qori@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887725",
    studentId: "20241025",
    className: "XI RPL 2",
    balance: 71000,
    status: "active",
    createdAt: "2026-01-19T12:15:00Z",
    updatedAt: "2026-01-19T12:15:00Z",
  },
  {
    id: "usr-stu-26",
    fullName: "Reza Firmansyah",
    email: "reza@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887726",
    studentId: "20241026",
    className: "XI RPL 2",
    balance: 59000,
    status: "active",
    createdAt: "2026-01-19T12:20:00Z",
    updatedAt: "2026-01-19T12:20:00Z",
  },
  // Additional students for XI TKJ 1
  {
    id: "usr-stu-27",
    fullName: "Santi Wulandari",
    email: "santi@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887727",
    studentId: "20241027",
    className: "XI TKJ 1",
    balance: 48000,
    status: "active",
    createdAt: "2026-01-19T12:25:00Z",
    updatedAt: "2026-01-19T12:25:00Z",
  },
  {
    id: "usr-stu-28",
    fullName: "Tomi Hidayat",
    email: "tomi@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887728",
    studentId: "20241028",
    className: "XI TKJ 1",
    balance: 55000,
    status: "active",
    createdAt: "2026-01-19T12:30:00Z",
    updatedAt: "2026-01-19T12:30:00Z",
  },
  // Additional students for XI SIJA 2
  {
    id: "usr-stu-29",
    fullName: "Umi Salamah",
    email: "umi@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887729",
    studentId: "20241029",
    className: "XI SIJA 2",
    balance: 62000,
    status: "active",
    createdAt: "2026-01-19T12:35:00Z",
    updatedAt: "2026-01-19T12:35:00Z",
  },
  // Additional students for XII RPL 1
  {
    id: "usr-stu-30",
    fullName: "Vina Anggraini",
    email: "vina@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887730",
    studentId: "20241030",
    className: "XII RPL 1",
    balance: 88000,
    status: "active",
    createdAt: "2026-01-19T12:40:00Z",
    updatedAt: "2026-01-19T12:40:00Z",
  },
  {
    id: "usr-stu-31",
    fullName: "Wahyu Santoso",
    email: "wahyu@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887731",
    studentId: "20241031",
    className: "XII RPL 1",
    balance: 76000,
    status: "active",
    createdAt: "2026-01-19T12:45:00Z",
    updatedAt: "2026-01-19T12:45:00Z",
  },
  // Additional students for XII SIJA 1
  {
    id: "usr-stu-32",
    fullName: "Xena Permata",
    email: "xena@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887732",
    studentId: "20241032",
    className: "XII SIJA 1",
    balance: 54000,
    status: "active",
    createdAt: "2026-01-19T12:50:00Z",
    updatedAt: "2026-01-19T12:50:00Z",
  },
  {
    id: "usr-stu-33",
    fullName: "Yoga Pratama",
    email: "yoga@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "student",
    whatsappNumber: "082199887733",
    studentId: "20241033",
    className: "XII SIJA 1",
    balance: 68000,
    status: "active",
    createdAt: "2026-01-19T12:55:00Z",
    updatedAt: "2026-01-19T12:55:00Z",
  },
  // Merchant/Tenant Accounts
  {
    id: "usr-merchant-1",
    fullName: "Ibu Nurhasanah",
    email: "kantin1@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "merchant",
    whatsappNumber: "081234567801",
    balance: 0,
    status: "active",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "usr-merchant-2",
    fullName: "Pak Joko Susilo",
    email: "kantin2@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "merchant",
    whatsappNumber: "081234567802",
    balance: 0,
    status: "active",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "usr-merchant-3",
    fullName: "Ibu Siti Fatimah",
    email: "kantin3@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "merchant",
    whatsappNumber: "081234567803",
    balance: 0,
    status: "active",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "usr-merchant-4",
    fullName: "Pak Bambang Wijaya",
    email: "kantin4@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "merchant",
    whatsappNumber: "081234567804",
    balance: 0,
    status: "active",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "usr-merchant-5",
    fullName: "Ibu Dewi Kartika",
    email: "kantin5@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "merchant",
    whatsappNumber: "081234567805",
    balance: 0,
    status: "active",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "usr-merchant-6",
    fullName: "Pak Ahmad Fauzi",
    email: "kantin6@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "merchant",
    whatsappNumber: "081234567806",
    balance: 0,
    status: "active",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "usr-merchant-7",
    fullName: "Ibu Rina Anggraini",
    email: "kantin7@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "merchant",
    whatsappNumber: "081234567807",
    balance: 0,
    status: "active",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "usr-merchant-8",
    fullName: "Pak Hendra Gunawan",
    email: "kantin8@kantinpay.sch.id",
    passwordHash: defaultPasswordHash,
    role: "merchant",
    whatsappNumber: "081234567808",
    balance: 0,
    status: "active",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
];

const initialCanteens: Canteen[] = [
  {
    id: "canteen-1",
    name: "Kantin 1",
    ownerName: "Ibu Nurhasanah",
    whatsappNumber: "081311223301",
    description: "Kantin Sehat — Nasi Rames, Ayam Goreng & Sayur Asem",
    category: "Makanan Berat",
    status: "active",
    dailyTotal: 345000,
    dailyCount: 28,
    connectionStatus: "online",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "canteen-2",
    name: "Kantin 2",
    ownerName: "Pak Joko Susilo",
    whatsappNumber: "081311223302",
    description: "Kantin Berkah — Mie Ayam Pangsit & Bakso Sapi Segar",
    category: "Mie & Bakso",
    status: "active",
    dailyTotal: 290000,
    dailyCount: 22,
    connectionStatus: "online",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "canteen-3",
    name: "Kantin 3",
    ownerName: "Ibu Siti Fatimah",
    whatsappNumber: "081311223303",
    description: "Dapur Bu Siti — Nasi Goreng Spesial & Ayam Geprek Sambal Korek",
    category: "Ayam & Nasi Goreng",
    status: "active",
    dailyTotal: 420000,
    dailyCount: 31,
    connectionStatus: "online",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "canteen-4",
    name: "Kantin 4",
    ownerName: "Pak Budi Hartono",
    whatsappNumber: "081311223304",
    description: "Kantin Pojok — Gorengan Hangat, Risol Mayo & Tahu Walik",
    category: "Snack & Gorengan",
    status: "active",
    dailyTotal: 185000,
    dailyCount: 37,
    connectionStatus: "online",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "canteen-5",
    name: "Kantin 5",
    ownerName: "Ibu Maya Anggraeni",
    whatsappNumber: "081311223305",
    description: "Kantin Ceria — Aneka Jus Buah Segar, Es Teh Manis & Pop Ice",
    category: "Minuman Segar",
    status: "active",
    dailyTotal: 260000,
    dailyCount: 45,
    connectionStatus: "online",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "canteen-6",
    name: "Kantin 6",
    ownerName: "Pak Slamet Riyadi",
    whatsappNumber: "081311223306",
    description: "Kantin Makmur — Soto Ayam Lamongan, Rawon Daging & Pecel Lele",
    category: "Makanan Tradisional",
    status: "active",
    dailyTotal: 310000,
    dailyCount: 24,
    connectionStatus: "online",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "canteen-7",
    name: "Kantin 7",
    ownerName: "Ibu Dewi Sartika",
    whatsappNumber: "081311223307",
    description: "Kantin Barokah — Roti Bakar Coklat Keju & Donat Kentang",
    category: "Kue & Bakery",
    status: "active",
    dailyTotal: 175000,
    dailyCount: 19,
    connectionStatus: "online",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
  {
    id: "canteen-8",
    name: "Kantin 8",
    ownerName: "Ibu Rita Wulandari",
    whatsappNumber: "081311223308",
    description: "Kantin Harmoni — Salad Buah, Siomay Bandung & Dimsum Kukus",
    category: "Dimsum & Salad",
    status: "active",
    dailyTotal: 215000,
    dailyCount: 20,
    connectionStatus: "online",
    createdAt: "2026-01-10T08:00:00Z",
    updatedAt: "2026-01-10T08:00:00Z",
  },
];

const initialTransactions: Transaction[] = [
  {
    id: "tx-1",
    referenceNumber: "KP-20260125-001",
    studentId: "usr-stu-1",
    studentName: "Ahmad Rifai",
    studentNis: "20241001",
    canteenId: "canteen-1",
    canteenName: "Kantin 1",
    type: "payment",
    amount: 15000,
    status: "success",
    description: "Pembayaran Nasi Rames Ayam di Kantin 1",
    createdAt: "2026-01-25T09:45:00Z",
  },
  {
    id: "tx-2",
    referenceNumber: "KP-20260125-002",
    studentId: "usr-stu-2",
    studentName: "Nurul Hidayah",
    studentNis: "20241002",
    canteenId: "canteen-3",
    canteenName: "Kantin 3",
    type: "payment",
    amount: 12000,
    status: "success",
    description: "Pembayaran Nasi Goreng Spesial di Kantin 3",
    createdAt: "2026-01-25T10:05:00Z",
  },
  {
    id: "tx-3",
    referenceNumber: "KP-20260125-003",
    studentId: "usr-stu-3",
    studentName: "Dimas Pratama",
    studentNis: "20241003",
    canteenId: "canteen-5",
    canteenName: "Kantin 5",
    type: "payment",
    amount: 5000,
    status: "success",
    description: "Pembayaran Es Jeruk Segar di Kantin 5",
    createdAt: "2026-01-25T10:15:00Z",
  },
  {
    id: "tx-4",
    referenceNumber: "KP-20260125-004",
    studentId: "usr-stu-4",
    studentName: "Siti Rahmawati",
    studentNis: "20241004",
    canteenId: "canteen-2",
    canteenName: "Kantin 2",
    type: "payment",
    amount: 14000,
    status: "success",
    description: "Pembayaran Mie Ayam Bakso di Kantin 2",
    createdAt: "2026-01-25T10:30:00Z",
  },
  {
    id: "tx-5",
    referenceNumber: "KP-20260125-005",
    studentId: "usr-stu-5",
    studentName: "Bagus Setiawan",
    studentNis: "20241005",
    canteenId: "canteen-4",
    canteenName: "Kantin 4",
    type: "payment",
    amount: 8000,
    status: "success",
    description: "Pembayaran Risol Mayo & Tahu Walik di Kantin 4",
    createdAt: "2026-01-25T10:40:00Z",
  },
  {
    id: "tx-6",
    referenceNumber: "KP-20260125-006",
    studentId: "usr-stu-5d",
    studentName: "Ashraf Pratama",
    studentNis: "20241023",
    canteenId: "canteen-1",
    canteenName: "Kantin 1",
    type: "payment",
    amount: 18000,
    status: "success",
    description: "Pembayaran Nasi Rames & Es Teh di Kantin 1",
    createdAt: "2026-01-25T09:35:00Z",
  },
  {
    id: "tx-7",
    referenceNumber: "KP-20260125-007",
    studentId: "usr-stu-5d",
    studentName: "Ashraf Pratama",
    studentNis: "20241023",
    canteenId: "canteen-5",
    canteenName: "Kantin 5",
    type: "payment",
    amount: 12000,
    status: "success",
    description: "Pembayaran Jus Alpukat di Kantin 5",
    createdAt: "2026-01-25T12:10:00Z",
  },
  {
    id: "tx-8",
    referenceNumber: "KP-20260125-008",
    studentId: "usr-stu-5c",
    studentName: "Indah Permata",
    studentNis: "20241022",
    canteenId: "canteen-2",
    canteenName: "Kantin 2",
    type: "payment",
    amount: 15000,
    status: "success",
    description: "Pembayaran Mie Ayam Bakso di Kantin 2",
    createdAt: "2026-01-25T12:15:00Z",
  },
  {
    id: "tx-9",
    referenceNumber: "KP-20260125-009",
    studentId: "usr-stu-5b",
    studentName: "Rudi Hartono",
    studentNis: "20241021",
    canteenId: "canteen-3",
    canteenName: "Kantin 3",
    type: "payment",
    amount: 14000,
    status: "success",
    description: "Pembayaran Ayam Geprek di Kantin 3",
    createdAt: "2026-01-25T09:45:00Z",
  },
  {
    id: "tx-top-1",
    referenceNumber: "TOP-20260125-001",
    studentId: "usr-stu-1",
    studentName: "Ahmad Rifai",
    studentNis: "20241001",
    type: "topup",
    amount: 50000,
    status: "success",
    description: "Top up saldo via Koperasi Sekolah oleh Pengurus",
    createdAt: "2026-01-25T08:15:00Z",
  },
  {
    id: "tx-top-2",
    referenceNumber: "TOP-20260125-002",
    studentId: "usr-stu-2",
    studentName: "Nurul Hidayah",
    studentNis: "20241002",
    type: "topup",
    amount: 100000,
    status: "success",
    description: "Top up saldo via Koperasi Sekolah oleh Pengurus",
    createdAt: "2026-01-25T08:30:00Z",
  },
];

const initialSettlements: MerchantSettlement[] = [
  {
    id: "stl-1",
    canteenId: "canteen-1",
    canteenName: "Kantin 1 (Bu Nurhasanah)",
    totalAmount: 345000,
    transactionCount: 28,
    status: "pending",
    referenceNumber: "STL-20260125-K01",
    settlementDate: "2026-01-25",
    createdAt: "2026-01-25T11:00:00Z",
  },
  {
    id: "stl-2",
    canteenId: "canteen-2",
    canteenName: "Kantin 2 (Pak Joko)",
    totalAmount: 290000,
    transactionCount: 22,
    status: "processing",
    referenceNumber: "STL-20260125-K02",
    settlementDate: "2026-01-25",
    createdAt: "2026-01-25T11:00:00Z",
  },
  {
    id: "stl-3",
    canteenId: "canteen-3",
    canteenName: "Kantin 3 (Ibu Siti)",
    totalAmount: 420000,
    transactionCount: 31,
    status: "settled",
    referenceNumber: "STL-20260125-K03",
    processedBy: "usr-admin-1",
    settlementDate: "2026-01-25",
    createdAt: "2026-01-25T11:00:00Z",
    settledAt: "2026-01-25T11:45:00Z",
  },
  {
    id: "stl-4",
    canteenId: "canteen-4",
    canteenName: "Kantin 4 (Pak Budi)",
    totalAmount: 185000,
    transactionCount: 37,
    status: "pending",
    referenceNumber: "STL-20260125-K04",
    settlementDate: "2026-01-25",
    createdAt: "2026-01-25T11:00:00Z",
  },
  {
    id: "stl-5",
    canteenId: "canteen-5",
    canteenName: "Kantin 5 (Bu Maya)",
    totalAmount: 260000,
    transactionCount: 45,
    status: "settled",
    referenceNumber: "STL-20260125-K05",
    processedBy: "usr-admin-1",
    settlementDate: "2026-01-25",
    createdAt: "2026-01-25T11:00:00Z",
    settledAt: "2026-01-25T12:00:00Z",
  },
  {
    id: "stl-6",
    canteenId: "canteen-6",
    canteenName: "Kantin 6 (Pak Slamet)",
    totalAmount: 310000,
    transactionCount: 24,
    status: "processing",
    referenceNumber: "STL-20260125-K06",
    settlementDate: "2026-01-25",
    createdAt: "2026-01-25T11:00:00Z",
  },
  {
    id: "stl-7",
    canteenId: "canteen-7",
    canteenName: "Kantin 7 (Ibu Dewi)",
    totalAmount: 175000,
    transactionCount: 19,
    status: "pending",
    referenceNumber: "STL-20260125-K07",
    settlementDate: "2026-01-25",
    createdAt: "2026-01-25T11:00:00Z",
  },
  {
    id: "stl-8",
    canteenId: "canteen-8",
    canteenName: "Kantin 8 (Bu Rita)",
    totalAmount: 215000,
    transactionCount: 20,
    status: "pending",
    referenceNumber: "STL-20260125-K08",
    settlementDate: "2026-01-25",
    createdAt: "2026-01-25T11:00:00Z",
  },
];

const initialNotifications: NotificationItem[] = [
  {
    id: "notif-1",
    userId: "usr-admin-1",
    title: "Rekap Harian Siap Diselesaikan",
    message: "8 kantin telah selesai beroperasi hari ini. Total nilai transaksi mencapai Rp2.200.000.",
    type: "info",
    createdAt: "2026-01-25T12:30:00Z",
  },
  {
    id: "notif-2",
    userId: "usr-admin-1",
    title: "Top-up Berhasil",
    message: "Top-up saldo siswa Nurul Hidayah sebesar Rp100.000 sukses dicatat.",
    type: "success",
    createdAt: "2026-01-25T08:30:00Z",
  },
];

// Single state holder for live operation
class DataStore {
  private users: User[] = [...initialUsers];
  private canteens: Canteen[] = [...initialCanteens];
  private transactions: Transaction[] = [...initialTransactions];
  private topups: TopUpRecord[] = [];
  private settlements: MerchantSettlement[] = [...initialSettlements];
  private notifications: NotificationItem[] = [...initialNotifications];
  private classLeaderTopUpLogs: ClassLeaderTopUpLog[] = [];
  private classBillings: Map<string, Omit<ClassBilling, "isFrozen">> = new Map();
  private payLaterConfig: PayLaterConfig = {
    maxLimit: 200000,
    baseDueDays: 3,
    reducedDueDays: 2,
    minDueDays: 1,
    cooldownDays: 7,
  };
  private payLaterRecords: Map<string, StudentPayLaterRecord> = new Map();
  private payLaterLogs: PayLaterLog[] = [];

  private ensurePayLaterState() {
    if (!this.payLaterConfig) {
      this.payLaterConfig = {
        maxLimit: 200000,
        baseDueDays: 3,
        reducedDueDays: 2,
        minDueDays: 1,
        cooldownDays: 7,
      };
    }
    if (!this.payLaterRecords) {
      this.payLaterRecords = new Map();
    }
    if (!this.payLaterLogs) {
      this.payLaterLogs = [];
    }
  }

  // Users
  getUsers(): User[] {
    return [...this.users];
  }

  getStudents(): User[] {
    return this.users.filter((u) => u.role === "student");
  }

  getUserById(id: string): User | undefined {
    return this.users.find((u) => u.id === id);
  }

  setUserPrivacyMode(userId: string, privacyMode: boolean): User | null {
    const user = this.users.find((u) => u.id === userId);
    if (!user) return null;
    user.privacyMode = Boolean(privacyMode);
    user.updatedAt = new Date().toISOString();
    return user;
  }

  getUserByEmail(email: string): User | undefined {
    return this.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim()
    );
  }

  getUserByWhatsapp(whatsapp: string): User | undefined {
    const clean = whatsapp.replace(/\D/g, "");
    return this.users.find((u) => u.whatsappNumber.replace(/\D/g, "") === clean);
  }

  addStudent(student: Omit<User, "id" | "role" | "createdAt" | "updatedAt">): User {
    const newUser: User = {
      id: `usr-stu-${Date.now()}`,
      role: "student",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...student,
    };
    this.users.unshift(newUser);
    return newUser;
  }

  addMerchant(merchant: Omit<User, "id" | "role" | "createdAt" | "updatedAt">): User {
    const newUser: User = {
      id: `usr-mer-${Date.now()}`,
      role: "merchant",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...merchant,
    };
    this.users.unshift(newUser);
    return newUser;
  }

  updateCanteen(id: string, updates: Partial<Canteen>): Canteen | null {
    const index = this.canteens.findIndex((c) => c.id === id);
    if (index === -1) return null;
    this.canteens[index] = {
      ...this.canteens[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.canteens[index];
  }
  deleteStudent(id: string): boolean {
    const index = this.users.findIndex((u) => u.id === id);
    if (index === -1) return false;
    this.users.splice(index, 1);
    return true;
  }
  updateStudent(id: string, updates: Partial<User>): User | null {
    const index = this.users.findIndex((u) => u.id === id);
    if (index === -1) return null;
    this.users[index] = {
      ...this.users[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.users[index];
  }

  // Canteens
  getCanteens(): Canteen[] {
    return [...this.canteens];
  }

  getCanteenById(id: string): Canteen | undefined {
    return this.canteens.find((c) => c.id === id);
  }

  addCanteen(canteen: Omit<Canteen, "id" | "createdAt" | "updatedAt" | "dailyTotal" | "dailyCount">): Canteen {
    const newCanteen: Canteen = {
      id: `canteen-${this.canteens.length + 1}`,
      dailyTotal: 0,
      dailyCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...canteen,
    };
    this.canteens.push(newCanteen);
    return newCanteen;
  }

  // Transactions
  getTransactions(): Transaction[] {
    return [...this.transactions];
  }

  getTransactionsByStudent(studentId: string): Transaction[] {
    return this.transactions.filter((t) => t.studentId === studentId);
  }

  getTransactionsByCanteen(canteenId: string): Transaction[] {
    return this.transactions.filter((t) => t.canteenId === canteenId);
  }

  // Top Up Operation (Server-side validation & Atomic update)
  topUp(studentId: string, amount: number, adminId: string): { success: boolean; message: string; topup?: TopUpRecord; user?: User } {
    if (amount <= 0) {
      return { success: false, message: "Nominal top up harus lebih besar dari 0" };
    }
    const student = this.getUserById(studentId);
    if (!student || student.role !== "student") {
      return { success: false, message: "Siswa tidak ditemukan" };
    }
    if (student.status !== "active") {
      return { success: false, message: "Akun siswa sedang dinonaktifkan" };
    }

    const admin = this.getUserById(adminId) || {
      id: "usr-admin-1",
      fullName: "Pengurus Koperasi Sekolah",
    };

    const previousBalance = student.balance;
    const newBalance = previousBalance + amount;
    student.balance = newBalance;
    student.updatedAt = new Date().toISOString();

    const txId = `tx-top-${Date.now()}`;
    const txRef = `TOP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(100 + Math.random() * 900)}`;

    const transaction: Transaction = {
      id: txId,
      referenceNumber: txRef,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId,
      type: "topup",
      amount: amount,
      status: "success",
      description: `Top up saldo via Koperasi Sekolah oleh ${admin.fullName}`,
      createdAt: new Date().toISOString(),
    };
    this.transactions.unshift(transaction);

    const topUpRecord: TopUpRecord = {
      id: `rec-${Date.now()}`,
      transactionId: txId,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId || "-",
      adminId: admin.id,
      adminName: admin.fullName,
      amount: amount,
      previousBalance: previousBalance,
      newBalance: newBalance,
      createdAt: new Date().toISOString(),
    };
    this.topups.unshift(topUpRecord);

    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: student.id,
      title: "Top-up Saldo Berhasil",
      message: `Saldo sebesar Rp${amount.toLocaleString("id-ID")} berhasil ditambahkan. Saldo saat ini: Rp${newBalance.toLocaleString("id-ID")}`,
      type: "success",
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: `Top up Rp${amount.toLocaleString("id-ID")} untuk ${student.fullName} berhasil!`,
      topup: topUpRecord,
      user: student,
    };
  }

  // Payment Operation (Server-side atomic transaction)
  processPayment(
    studentId: string,
    canteenId: string,
    amount: number,
    description?: string
  ): { success: boolean; message: string; transaction?: Transaction; remainingBalance?: number } {
    if (amount <= 0) {
      return { success: false, message: "Nominal pembayaran tidak valid" };
    }

    const student = this.getUserById(studentId);
    if (!student || student.role !== "student") {
      return { success: false, message: "Identitas siswa tidak valid" };
    }

    if (student.status !== "active") {
      return { success: false, message: "Akun siswa tidak aktif" };
    }

    // Check 1x24h overdue class billing freeze
    if (student.className && this.isClassFrozen(student.className)) {
      return {
        success: false,
        message: `Saldo kelas ${student.className} sedang dibekukan sementara karena tagihan top-up ketua kelas melewati batas 1x24 jam. Silakan selesaikan setoran ke Koperasi Sekolah.`,
      };
    }

    // Check personal PayLater freeze (limit Rp 200.000 reached or overdue)
    const payLater = this.getStudentPayLater(student.id);
    if (payLater.isBalanceFrozen) {
      return {
        success: false,
        message: payLater.isOverdue
          ? `Saldo Anda sedang dibekukan karena tagihan PayLater sebesar Rp${payLater.usedAmount.toLocaleString("id-ID")} melewati batas jatuh tempo. Silakan lunasi di Koperasi terlebih dahulu.`
          : `Saldo Anda sedang dibekukan karena limit PayLater Rp${payLater.maxLimit.toLocaleString("id-ID")} telah mentok. Lunasi tagihan PayLater di Koperasi agar saldo dapat digunakan kembali.`,
      };
    }

    if (student.balance < amount) {
      return {
        success: false,
        message: `Saldo tidak mencukupi. Saldo Anda Rp${student.balance.toLocaleString("id-ID")}, dibutuhkan Rp${amount.toLocaleString("id-ID")}`,
      };
    }

    const canteen = this.getCanteenById(canteenId);
    if (!canteen) {
      return { success: false, message: "Kantin tujuan tidak ditemukan" };
    }

    // Atomic execution
    student.balance -= amount;
    student.updatedAt = new Date().toISOString();

    canteen.dailyTotal += amount;
    canteen.dailyCount += 1;
    canteen.updatedAt = new Date().toISOString();

    const txRef = `KP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;
    const transaction: Transaction = {
      id: `tx-${Date.now()}`,
      referenceNumber: txRef,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId,
      canteenId: canteen.id,
      canteenName: canteen.name,
      type: "payment",
      amount: amount,
      status: "success",
      description: description || `Pembayaran di ${canteen.name} (${canteen.ownerName})`,
      createdAt: new Date().toISOString(),
    };
    this.transactions.unshift(transaction);

    // Update settlement record for this canteen
    const stl = this.settlements.find((s) => s.canteenId === canteen.id);
    if (stl) {
      stl.totalAmount += amount;
      stl.transactionCount += 1;
    }

    return {
      success: true,
      message: `Pembayaran sebesar Rp${amount.toLocaleString("id-ID")} di ${canteen.name} berhasil!`,
      transaction: transaction,
      remainingBalance: student.balance,
    };
  }

  // Settlements
  getSettlements(): MerchantSettlement[] {
    return [...this.settlements];
  }

  updateSettlementStatus(id: string, status: "pending" | "processing" | "settled", adminId: string): MerchantSettlement | null {
    const stl = this.settlements.find((s) => s.id === id);
    if (!stl) return null;
    stl.status = status;
    if (status === "settled") {
      stl.settledAt = new Date().toISOString();
      stl.processedBy = adminId;
    }
    return stl;
  }

  // Analytics & KPIs
  getKPIs() {
    const students = this.getStudents();
    const totalStudents = students.length;
    const totalStudentBalance = students.reduce((acc, curr) => acc + curr.balance, 0);
    const payments = this.transactions.filter((t) => t.type === "payment" && t.status === "success");
    const totalTransactions = payments.length;
    const totalTransactionValue = payments.reduce((acc, curr) => acc + curr.amount, 0);

    return {
      totalStudents,
      totalStudentBalance,
      totalTransactions,
      totalTransactionValue,
    };
  }

  // Notifications
  getNotifications(): NotificationItem[] {
    return [...this.notifications];
  }

  // Class Leader Top-Up Logs
  getClassLeaderTopUpLogs(): ClassLeaderTopUpLog[] {
    return [...this.classLeaderTopUpLogs];
  }

  getPendingClassLeaderTopUps(): ClassLeaderTopUpLog[] {
    return this.classLeaderTopUpLogs.filter((log) => log.status === "pending");
  }

  // Class Billing & Configurable Deadline (Default 2 Hari) Freeze Management
  getClassBilling(className: string): ClassBilling {
    if (!(this.classBillings instanceof Map)) {
      this.classBillings = new Map();
    }
    const existing = this.classBillings.get(className);
    if (!existing) {
      return {
        className,
        totalBilled: 0,
        paidAmount: 0,
        remainingAmount: 0,
        dueDays: 2,
        dueAt: null,
        isFrozen: false,
        updatedAt: new Date().toISOString(),
      };
    }
    const isFrozen =
      existing.remainingAmount > 0 &&
      existing.dueAt !== null &&
      Date.now() > new Date(existing.dueAt).getTime();

    return {
      ...existing,
      dueDays: existing.dueDays ?? 2,
      isFrozen,
    };
  }

  setClassBillingDueDays(
    className: string,
    dueDays: number
  ): { success: boolean; message: string; billing?: ClassBilling } {
    if (!(this.classBillings instanceof Map)) {
      this.classBillings = new Map();
    }
    const clampedDays = Math.max(1, Math.min(30, Math.floor(Number(dueDays))));
    if (!clampedDays || Number.isNaN(clampedDays)) {
      return { success: false, message: "Masukkan jumlah hari tenggat yang valid (1–30 hari)." };
    }

    const current = this.getClassBilling(className);
    const oldDays = current.dueDays ?? 2;
    const now = new Date().toISOString();

    let nextDueAt = current.dueAt;
    if (current.remainingAmount > 0) {
      if (current.dueAt) {
        const deltaMs = (clampedDays - oldDays) * 24 * 60 * 60 * 1000;
        nextDueAt = new Date(
          Math.max(Date.now() + 60 * 60 * 1000, new Date(current.dueAt).getTime() + deltaMs)
        ).toISOString();
      } else {
        nextDueAt = new Date(Date.now() + clampedDays * 24 * 60 * 60 * 1000).toISOString();
      }
    }

    this.classBillings.set(className, {
      className,
      totalBilled: current.totalBilled,
      paidAmount: current.paidAmount,
      remainingAmount: current.remainingAmount,
      dueDays: clampedDays,
      dueAt: nextDueAt,
      lastPaymentAt: current.lastPaymentAt,
      updatedAt: now,
    });

    return {
      success: true,
      message: `Tenggat tagihan kelas ${className} ke Koperasi diatur menjadi ${clampedDays} hari.`,
      billing: this.getClassBilling(className),
    };
  }

  getAllClassBillings(): ClassBilling[] {
    if (!(this.classBillings instanceof Map)) {
      this.classBillings = new Map();
    }
    return Array.from(this.classBillings.keys()).map((cls) => this.getClassBilling(cls));
  }

  isClassFrozen(className?: string): boolean {
    if (!className) return false;
    return this.getClassBilling(className).isFrozen;
  }

  payClassBilling(
    className: string,
    amount?: number,
    adminId = "usr-admin-1"
  ): { success: boolean; message: string; billing?: ClassBilling } {
    const current = this.getClassBilling(className);
    if (current.remainingAmount <= 0) {
      return { success: false, message: `Kelas ${className} tidak memiliki tagihan tertunggak.` };
    }

    const payAmount =
      amount === undefined || amount >= current.remainingAmount
        ? current.remainingAmount
        : Math.floor(amount);

    if (payAmount <= 0) {
      return { success: false, message: "Nominal pembayaran harus lebih besar dari Rp 0." };
    }

    const newPaid = current.paidAmount + payAmount;
    const newRemaining = Math.max(0, current.remainingAmount - payAmount);
    const isSettled = newRemaining === 0;
    const now = new Date().toISOString();

    this.classBillings.set(className, {
      className,
      totalBilled: isSettled ? 0 : current.totalBilled,
      paidAmount: isSettled ? 0 : newPaid,
      remainingAmount: newRemaining,
      dueDays: current.dueDays ?? 2,
      dueAt: isSettled ? null : current.dueAt,
      lastPaymentAt: now,
      updatedAt: now,
    });

    // If fully settled, mark pending top-up logs for this class as approved
    if (isSettled) {
      for (const log of this.classLeaderTopUpLogs) {
        if (log.className === className && log.status === "pending") {
          log.status = "approved";
          log.approvedBy = adminId;
          log.approvedAt = now;
        }
      }
    }

    // Notify class leader
    const classLeader = this.users.find(
      (u) => u.role === "student" && u.className === className && u.isClassLeader
    );
    if (classLeader) {
      this.notifications.unshift({
        id: `notif-bill-${Date.now()}`,
        userId: classLeader.id,
        title: isSettled ? "Tagihan Kelas Lunas" : "Pembayaran Sebagian Diterima",
        message: isSettled
          ? `Setoran tagihan kelas ${className} sebesar Rp${payAmount.toLocaleString("id-ID")} telah diterima Koperasi. Saldo kelas aktif normal kembali.`
          : `Setoran sebesar Rp${payAmount.toLocaleString("id-ID")} dicatat Koperasi. Sisa tagihan kelas ${className}: Rp${newRemaining.toLocaleString("id-ID")}.`,
        type: "success",
        createdAt: now,
      });
    }

    const updatedBilling = this.getClassBilling(className);
    return {
      success: true,
      message: isSettled
        ? `Tagihan kelas ${className} telah LUNAS (Rp${payAmount.toLocaleString("id-ID")}). Saldo kelas otomatis aktif kembali!`
        : `Pembayaran sebagian Rp${payAmount.toLocaleString("id-ID")} berhasil dicatat. Sisa tagihan: Rp${newRemaining.toLocaleString("id-ID")}.`,
      billing: updatedBilling,
    };
  }

  createClassLeaderTopUpLog(data: Omit<ClassLeaderTopUpLog, "id" | "createdAt">): ClassLeaderTopUpLog {
    const now = new Date().toISOString();
    const targetStudent = this.getUserById(data.targetStudentId);

    // Immediately credit target student's balance so they can use it within 1x24h window
    if (targetStudent && targetStudent.role === "student") {
      targetStudent.balance += data.amount;
      targetStudent.updatedAt = now;

      // Record transaction
      this.transactions.unshift({
        id: `tx-cltop-${Date.now()}`,
        referenceNumber: `CLTOP-${now.slice(0, 10).replace(/-/g, "")}-${Math.floor(100 + Math.random() * 900)}`,
        studentId: targetStudent.id,
        studentName: targetStudent.fullName,
        studentNis: targetStudent.studentId,
        type: "topup",
        amount: data.amount,
        status: "success",
        description: `Top-up oleh Ketua Kelas ${data.classLeaderName} (${data.className})`,
        createdAt: now,
      });

      // Notify target student
      this.notifications.unshift({
        id: `notif-stu-${Date.now()}`,
        userId: targetStudent.id,
        title: "Top-Up Saldo Masuk",
        message: `Saldo Rp${data.amount.toLocaleString("id-ID")} ditambahkan oleh Ketua Kelas ${data.classLeaderName}. Saldo saat ini: Rp${targetStudent.balance.toLocaleString("id-ID")}.`,
        type: "success",
        createdAt: now,
      });
    }

    // Update class billing & set deadline (default 2 hari, or custom admin setting) if not already set
    if (!(this.classBillings instanceof Map)) {
      this.classBillings = new Map();
    }
    const existingBill = this.classBillings.get(data.className);
    const dueDays = existingBill?.dueDays ?? 2;
    const deadlineIso = new Date(Date.now() + dueDays * 24 * 60 * 60 * 1000).toISOString();

    this.classBillings.set(data.className, {
      className: data.className,
      totalBilled: (existingBill?.totalBilled || 0) + data.amount,
      paidAmount: existingBill?.paidAmount || 0,
      remainingAmount: (existingBill?.remainingAmount || 0) + data.amount,
      dueDays,
      dueAt: existingBill && existingBill.remainingAmount > 0 && existingBill.dueAt
        ? existingBill.dueAt
        : deadlineIso,
      lastPaymentAt: existingBill?.lastPaymentAt,
      updatedAt: now,
    });

    const newLog: ClassLeaderTopUpLog = {
      id: `cltop-${Date.now()}`,
      ...data,
      createdAt: now,
    };
    this.classLeaderTopUpLogs.unshift(newLog);

    // Create notification for admin
    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: "usr-admin-1", // Admin user ID
      title: `Log Top-Up Ketua Kelas (Tenggat ${dueDays} Hari)`,
      message: `${data.classLeaderName} (Kelas ${data.className}) melakukan top-up Rp${data.amount.toLocaleString("id-ID")} untuk ${data.targetStudentName} (NIS: ${data.targetStudentNis}). Masuk tagihan kelas ke Koperasi.`,
      type: "info",
      createdAt: now,
    });

    return newLog;
  }

  approveClassLeaderTopUp(logId: string, adminId: string): { success: boolean; message: string; log?: ClassLeaderTopUpLog } {
    const log = this.classLeaderTopUpLogs.find((l) => l.id === logId);
    if (!log) {
      return { success: false, message: "Log tidak ditemukan" };
    }

    if (log.status !== "pending") {
      return { success: false, message: "Log sudah diproses sebelumnya" };
    }

    // Approve marks the billing settled for this log's amount (balance was already credited upon top-up)
    const student = this.getUserById(log.targetStudentId);
    if (!student || student.role !== "student") {
      return { success: false, message: "Siswa tidak ditemukan" };
    }

    // Reduce class billing by this log's amount
    this.payClassBilling(log.className, log.amount, adminId);

    // Update log status
    log.status = "approved";
    log.approvedBy = adminId;
    log.approvedAt = new Date().toISOString();

    // Create notification for student
    this.notifications.unshift({
      id: `notif-${Date.now()}-student`,
      userId: student.id,
      title: "Top-Up Saldo Berhasil",
      message: `Saldo sebesar Rp${log.amount.toLocaleString("id-ID")} berhasil ditambahkan oleh ketua kelas ${log.classLeaderName}. Saldo saat ini: Rp${student.balance.toLocaleString("id-ID")}`,
      type: "success",
      createdAt: new Date().toISOString(),
    });

    // Create notification for class leader
    const classLeader = this.getUserById(log.classLeaderId);
    if (classLeader) {
      this.notifications.unshift({
        id: `notif-${Date.now()}-leader`,
        userId: classLeader.id,
        title: "Top-Up Disetujui",
        message: `Top-up untuk ${log.targetStudentName} sebesar Rp${log.amount.toLocaleString("id-ID")} telah disetujui oleh koperasi.`,
        type: "success",
        createdAt: new Date().toISOString(),
      });
    }

    return {
      success: true,
      message: `Top-up untuk ${log.targetStudentName} sebesar Rp${log.amount.toLocaleString("id-ID")} berhasil disetujui!`,
      log,
    };
  }

  rejectClassLeaderTopUp(logId: string, adminId: string, reason?: string): { success: boolean; message: string; log?: ClassLeaderTopUpLog } {
    const log = this.classLeaderTopUpLogs.find((l) => l.id === logId);
    if (!log) {
      return { success: false, message: "Log tidak ditemukan" };
    }

    if (log.status !== "pending") {
      return { success: false, message: "Log sudah diproses sebelumnya" };
    }

    // Update log status
    log.status = "rejected";
    log.approvedBy = adminId;
    log.approvedAt = new Date().toISOString();
    if (reason) {
      log.rejectionReason = reason;
    }

    // Create notification for class leader
    const classLeader = this.getUserById(log.classLeaderId);
    if (classLeader) {
      this.notifications.unshift({
        id: `notif-${Date.now()}-leader`,
        userId: classLeader.id,
        title: "Top-Up Ditolak",
        message: `Top-up untuk ${log.targetStudentName} sebesar Rp${log.amount.toLocaleString("id-ID")} ditolak oleh koperasi.${reason ? ` Alasan: ${reason}` : ""}`,
        type: "error",
        createdAt: new Date().toISOString(),
      });
    }

    return {
      success: true,
      message: `Top-up untuk ${log.targetStudentName} berhasil ditolak.`,
      log,
    };
  }

  // Ensure newly added seed users (including merchant accounts) & transactions are synced into existing HMR singleton
  syncSeedData() {
    for (const seedUser of initialUsers) {
      if (!this.users.some((u) => u.id === seedUser.id || u.email === seedUser.email)) {
        this.users.push({ ...seedUser });
      }
    }
    for (const seedTx of initialTransactions) {
      if (!this.transactions.some((t) => t.id === seedTx.id)) {
        this.transactions.push({ ...seedTx });
      }
    }

    this.ensurePayLaterState();
  }

  // =========================================================================
  // STUDENT PAYLATER ENGINE (Per-Account Limit, Dynamic Days, Freeze & Cooldown)
  // =========================================================================

  getPayLaterConfig(): PayLaterConfig {
    this.ensurePayLaterState();
    return { ...this.payLaterConfig };
  }

  updatePayLaterConfig(updates: Partial<PayLaterConfig>): PayLaterConfig {
    this.ensurePayLaterState();
    const nextBase = Math.max(1, Math.min(30, Math.floor(updates.baseDueDays ?? this.payLaterConfig.baseDueDays)));
    const nextMin = Math.max(1, Math.min(nextBase, Math.floor(updates.minDueDays ?? this.payLaterConfig.minDueDays)));
    const nextReduced = Math.max(
      nextMin,
      Math.min(nextBase, Math.floor(updates.reducedDueDays ?? this.payLaterConfig.reducedDueDays))
    );
    const nextMaxLimit = Math.max(
      10000,
      Math.min(1000000, Math.floor(updates.maxLimit ?? this.payLaterConfig.maxLimit))
    );
    const nextCooldown = Math.max(
      1,
      Math.min(30, Math.floor(updates.cooldownDays ?? this.payLaterConfig.cooldownDays))
    );

    this.payLaterConfig = {
      maxLimit: nextMaxLimit,
      baseDueDays: nextBase,
      reducedDueDays: nextReduced,
      minDueDays: nextMin,
      cooldownDays: nextCooldown,
    };
    return { ...this.payLaterConfig };
  }

  getStudentPayLater(studentId: string): StudentPayLaterStatus {
    this.ensurePayLaterState();
    const cfg = this.payLaterConfig;
    const now = Date.now();

    const record: StudentPayLaterRecord = this.payLaterRecords.get(studentId) || {
      studentId,
      usedAmount: 0,
      borrowCount: 0,
      currentDueDays: cfg.baseDueDays,
      customBaseDueDays: cfg.baseDueDays,
      customReducedDueDays: cfg.reducedDueDays,
      customMinDueDays: cfg.minDueDays,
      dueAt: null,
      isLimitLocked: false,
      cooldownUntil: null,
      updatedAt: new Date().toISOString(),
    };

    const isOverdue = Boolean(
      record.usedAmount > 0 && record.dueAt && now > new Date(record.dueAt).getTime()
    );

    // Real balance is frozen whenever PayLater hits max limit (or limit-locked until paid off) OR is overdue
    const isBalanceFrozen = Boolean(
      record.usedAmount > 0 &&
        (record.usedAmount >= cfg.maxLimit || record.isLimitLocked || isOverdue)
    );

    const cooldownEndMs = record.cooldownUntil ? new Date(record.cooldownUntil).getTime() : 0;
    const isCooldownActive = record.usedAmount === 0 && cooldownEndMs > now;
    const cooldownRemainingDays = isCooldownActive
      ? Math.max(1, Math.ceil((cooldownEndMs - now) / (24 * 60 * 60 * 1000)))
      : 0;

    const remainingLimit = Math.max(0, cfg.maxLimit - record.usedAmount);

    let blockReason: string | null = null;
    if (isCooldownActive) {
      blockReason = `PayLater sedang masa jeda (cooldown) selama ${cooldownRemainingDays} hari lagi setelah pelunasan. Saldo asli tetap dapat digunakan.`;
    } else if (isOverdue) {
      blockReason = `Tagihan PayLater melewati batas jatuh tempo. Lunasi tagihan di Koperasi terlebih dahulu.`;
    } else if (record.isLimitLocked || record.usedAmount >= cfg.maxLimit) {
      blockReason = `Limit PayLater Rp${cfg.maxLimit.toLocaleString("id-ID")} telah tercapai. Lunasi seluruh tagihan hingga Rp 0 terlebih dahulu.`;
    }

    const canUsePayLater = !blockReason && remainingLimit > 0;

    return {
      ...record,
      maxLimit: cfg.maxLimit,
      remainingLimit,
      isOverdue,
      isBalanceFrozen,
      isCooldownActive,
      cooldownRemainingDays,
      canUsePayLater,
      blockReason,
    };
  }

  getAllStudentPayLaters(): Array<{
    student: Omit<User, "passwordHash">;
    payLater: StudentPayLaterStatus;
  }> {
    this.ensurePayLaterState();
    return this.getStudents()
      .map((s) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { passwordHash, ...safeStudent } = s;
        return {
          student: safeStudent,
          payLater: this.getStudentPayLater(s.id),
        };
      })
      .sort((a, b) => {
        if (b.payLater.usedAmount !== a.payLater.usedAmount) {
          return b.payLater.usedAmount - a.payLater.usedAmount;
        }
        if (b.payLater.isCooldownActive !== a.payLater.isCooldownActive) {
          return b.payLater.isCooldownActive ? 1 : -1;
        }
        return a.student.fullName.localeCompare(b.student.fullName);
      });
  }

  getPayLaterLogs(): PayLaterLog[] {
    this.ensurePayLaterState();
    return [...this.payLaterLogs];
  }

  borrowPayLater(
    studentId: string,
    canteenId: string,
    amount: number,
    description?: string
  ): {
    success: boolean;
    message: string;
    transaction?: Transaction;
    payLater?: StudentPayLaterStatus;
    remainingBalance?: number;
  } {
    this.ensurePayLaterState();
    if (amount <= 0) {
      return { success: false, message: "Nominal pembayaran PayLater tidak valid." };
    }

    const student = this.getUserById(studentId);
    if (!student || student.role !== "student") {
      return { success: false, message: "Akun siswa tidak valid." };
    }

    if (student.status !== "active") {
      return { success: false, message: "Akun siswa sedang tidak aktif." };
    }

    if (student.className && this.isClassFrozen(student.className)) {
      return {
        success: false,
        message: `Saldo kelas ${student.className} sedang dibekukan sementara karena tagihan kelas melewati batas 1x24 jam.`,
      };
    }

    const status = this.getStudentPayLater(student.id);
    if (!status.canUsePayLater) {
      return {
        success: false,
        message: status.blockReason || "Fitur PayLater tidak tersedia saat ini.",
      };
    }

    if (amount > status.remainingLimit) {
      return {
        success: false,
        message: `Nominal melebihi sisa limit PayLater Anda (Sisa limit: Rp${status.remainingLimit.toLocaleString("id-ID")} dari maksimal Rp${status.maxLimit.toLocaleString("id-ID")}).`,
      };
    }

    const canteen = this.getCanteenById(canteenId);
    if (!canteen) {
      return { success: false, message: "Kantin tujuan tidak ditemukan." };
    }

    const cfg = this.payLaterConfig;
    const baseDays = status.customBaseDueDays ?? cfg.baseDueDays;
    const reducedDays = status.customReducedDueDays ?? cfg.reducedDueDays;
    const minDays = status.customMinDueDays ?? cfg.minDueDays;

    const nextBorrowCount = status.borrowCount + 1;
    const nextUsedAmount = status.usedAmount + amount;

    // Dynamic deadline using per-student configured days:
    // 1st borrow = baseDays (default 3 hari)
    // 2nd borrow = reducedDays (default 2 hari)
    // 3rd+ borrow = decreases further down to minDays (default 1 hari)
    let nextDueDays = baseDays;
    if (nextBorrowCount === 2) {
      nextDueDays = reducedDays;
    } else if (nextBorrowCount >= 3) {
      nextDueDays = Math.max(minDays, reducedDays - (nextBorrowCount - 2));
    }

    const nextDueAt = new Date(
      Date.now() + nextDueDays * 24 * 60 * 60 * 1000
    ).toISOString();

    const hitLimit = nextUsedAmount >= cfg.maxLimit;

    const updatedRecord: StudentPayLaterRecord = {
      studentId: student.id,
      usedAmount: nextUsedAmount,
      borrowCount: nextBorrowCount,
      currentDueDays: nextDueDays,
      customBaseDueDays: baseDays,
      customReducedDueDays: reducedDays,
      customMinDueDays: minDays,
      dueAt: nextDueAt,
      isLimitLocked: status.isLimitLocked || hitLimit,
      cooldownUntil: null,
      updatedAt: new Date().toISOString(),
    };

    this.payLaterRecords.set(student.id, updatedRecord);

    // Credit canteen sales immediately
    canteen.dailyTotal += amount;
    canteen.dailyCount += 1;
    canteen.updatedAt = new Date().toISOString();

    const txRef = `PL-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;
    const transaction: Transaction = {
      id: `tx-pl-${Date.now()}`,
      referenceNumber: txRef,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId,
      canteenId: canteen.id,
      canteenName: canteen.name,
      type: "payment",
      amount,
      status: "success",
      description: description
        ? `[PayLater] ${description}`
        : `[PayLater] Jajan di ${canteen.name}`,
      createdAt: new Date().toISOString(),
    };
    this.transactions.unshift(transaction);

    this.payLaterLogs.unshift({
      id: `pllog-${Date.now()}`,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId || "-",
      className: student.className || "-",
      action: "borrow",
      amount,
      remainingAfter: nextUsedAmount,
      note: `PayLater ke ${canteen.name} (Batas bayar: ${nextDueDays} hari)${hitLimit ? " — Limit mentok, saldo dibekukan" : ""}`,
      createdAt: new Date().toISOString(),
    });

    this.notifications.unshift({
      id: `notif-pl-${Date.now()}`,
      userId: student.id,
      title: hitLimit ? "Limit PayLater Mentok (Saldo Dibekukan)" : "Pembayaran PayLater Berhasil",
      message: hitLimit
        ? `Tagihan PayLater Anda mencapai batas maksimal Rp${cfg.maxLimit.toLocaleString("id-ID")}. Saldo utama dibekukan sementara sampai tagihan PayLater dilunasi di Koperasi.`
        : `PayLater Rp${amount.toLocaleString("id-ID")} di ${canteen.name} berhasil. Total tagihan: Rp${nextUsedAmount.toLocaleString("id-ID")} (batas bayar: ${nextDueDays} hari).`,
      type: hitLimit ? "warning" : "info",
      createdAt: new Date().toISOString(),
    });

    const freshStatus = this.getStudentPayLater(student.id);

    return {
      success: true,
      message: hitLimit
        ? `Pembayaran PayLater berhasil. Limit Rp${cfg.maxLimit.toLocaleString("id-ID")} tercapai — saldo dibekukan sampai tagihan lunas.`
        : `Pembayaran PayLater Rp${amount.toLocaleString("id-ID")} di ${canteen.name} berhasil! Batas pelunasan: ${nextDueDays} hari.`,
      transaction,
      payLater: freshStatus,
      remainingBalance: student.balance,
    };
  }

  repayPayLater(
    studentId: string,
    amount: number
  ): {
    success: boolean;
    message: string;
    payLater?: StudentPayLaterStatus;
  } {
    this.ensurePayLaterState();
    const student = this.getUserById(studentId);
    if (!student || student.role !== "student") {
      return { success: false, message: "Siswa tidak ditemukan." };
    }

    const current = this.getStudentPayLater(student.id);
    if (current.usedAmount <= 0) {
      return { success: false, message: `${student.fullName} tidak memiliki tagihan PayLater aktif.` };
    }

    const payAmount = Math.floor(Number(amount));
    if (!payAmount || payAmount <= 0) {
      return { success: false, message: "Masukkan nominal pembayaran yang valid." };
    }

    const applied = Math.min(current.usedAmount, payAmount);
    const remaining = Math.max(0, current.usedAmount - applied);
    const cfg = this.payLaterConfig;

    let updatedRecord: StudentPayLaterRecord;
    if (remaining === 0) {
      // Fully paid off -> unfreeze real balance & start 1-week (cooldownDays) cooldown on PayLater!
      const cooldownUntil = new Date(
        Date.now() + cfg.cooldownDays * 24 * 60 * 60 * 1000
      ).toISOString();
      updatedRecord = {
        studentId: student.id,
        usedAmount: 0,
        borrowCount: 0,
        currentDueDays: current.customBaseDueDays ?? cfg.baseDueDays,
        customBaseDueDays: current.customBaseDueDays ?? cfg.baseDueDays,
        customReducedDueDays: current.customReducedDueDays ?? cfg.reducedDueDays,
        customMinDueDays: current.customMinDueDays ?? cfg.minDueDays,
        dueAt: null,
        isLimitLocked: false,
        cooldownUntil,
        updatedAt: new Date().toISOString(),
      };
    } else {
      updatedRecord = {
        studentId: student.id,
        usedAmount: remaining,
        borrowCount: current.borrowCount,
        currentDueDays: current.currentDueDays,
        customBaseDueDays: current.customBaseDueDays ?? cfg.baseDueDays,
        customReducedDueDays: current.customReducedDueDays ?? cfg.reducedDueDays,
        customMinDueDays: current.customMinDueDays ?? cfg.minDueDays,
        dueAt: current.dueAt,
        isLimitLocked: current.isLimitLocked,
        cooldownUntil: null,
        updatedAt: new Date().toISOString(),
      };
    }

    this.payLaterRecords.set(student.id, updatedRecord);

    this.payLaterLogs.unshift({
      id: `pllog-${Date.now()}`,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId || "-",
      className: student.className || "-",
      action: "repay",
      amount: applied,
      remainingAfter: remaining,
      note:
        remaining === 0
          ? `Pelunasan penuh PayLater. Saldo utama aktif kembali; PayLater cooldown ${cfg.cooldownDays} hari.`
          : `Pembayaran cicilan PayLater Rp${applied.toLocaleString("id-ID")}. Sisa tagihan: Rp${remaining.toLocaleString("id-ID")}.`,
      createdAt: new Date().toISOString(),
    });

    this.notifications.unshift({
      id: `notif-pl-repay-${Date.now()}`,
      userId: student.id,
      title: remaining === 0 ? "Tagihan PayLater Lunas!" : "Pembayaran PayLater Diterima",
      message:
        remaining === 0
          ? `Tagihan PayLater Anda sebesar Rp${applied.toLocaleString("id-ID")} telah LUNAS! Saldo asli & top-up Anda aktif kembali. Fitur PayLater masuk masa jeda ${cfg.cooldownDays} hari.`
          : `Koperasi mencatat pembayaran PayLater sebesar Rp${applied.toLocaleString("id-ID")}. Sisa tagihan Anda sekarang Rp${remaining.toLocaleString("id-ID")}.`,
      type: "success",
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message:
        remaining === 0
          ? `PayLater ${student.fullName} LUNAS! Saldo asli aktif kembali dan PayLater masuk jeda ${cfg.cooldownDays} hari.`
          : `Tagihan PayLater ${student.fullName} dikurangi Rp${applied.toLocaleString("id-ID")}. Sisa tagihan: Rp${remaining.toLocaleString("id-ID")}.`,
      payLater: this.getStudentPayLater(student.id),
    };
  }

  repayPayLaterByClassLeader(
    classLeaderId: string,
    targetStudentId: string,
    amount: number
  ): {
    success: boolean;
    message: string;
    payLater?: StudentPayLaterStatus;
    billing?: ClassBilling;
  } {
    this.ensurePayLaterState();
    const leader = this.getUserById(classLeaderId);
    if (!leader || leader.role !== "student" || !leader.isClassLeader) {
      return { success: false, message: "Hanya Ketua Kelas yang dapat menerima pembayaran PayLater teman." };
    }

    const target = this.getUserById(targetStudentId);
    if (!target || target.role !== "student") {
      return { success: false, message: "Siswa tujuan tidak ditemukan." };
    }

    if (target.className !== leader.className) {
      return {
        success: false,
        message: "Anda hanya dapat menerima pembayaran PayLater untuk siswa di kelas Anda sendiri.",
      };
    }

    const currentBefore = this.getStudentPayLater(target.id);
    if (currentBefore.usedAmount <= 0) {
      return { success: false, message: `${target.fullName} tidak memiliki tagihan PayLater aktif.` };
    }

    const payAmount = Math.floor(Number(amount));
    if (!payAmount || payAmount <= 0) {
      return { success: false, message: "Masukkan nominal pembayaran yang valid." };
    }

    const applied = Math.min(currentBefore.usedAmount, payAmount);
    const repayResult = this.repayPayLater(target.id, applied);
    if (!repayResult.success) {
      return repayResult;
    }

    // Add collected cash to Class Billing (Tagihan Kelas ke Koperasi) just like Class Leader Top-Up
    const className = leader.className || "";
    if (!(this.classBillings instanceof Map)) {
      this.classBillings = new Map();
    }
    const existingBill = this.classBillings.get(className);
    const dueDays = existingBill?.dueDays ?? 2;
    const now = new Date().toISOString();
    const deadlineIso = new Date(Date.now() + dueDays * 24 * 60 * 60 * 1000).toISOString();

    this.classBillings.set(className, {
      className,
      totalBilled: (existingBill?.totalBilled || 0) + applied,
      paidAmount: existingBill?.paidAmount || 0,
      remainingAmount: (existingBill?.remainingAmount || 0) + applied,
      dueDays,
      dueAt:
        existingBill && existingBill.remainingAmount > 0 && existingBill.dueAt
          ? existingBill.dueAt
          : deadlineIso,
      lastPaymentAt: existingBill?.lastPaymentAt,
      updatedAt: now,
    });

    // Notify Admin Koperasi
    this.notifications.unshift({
      id: `notif-cl-pl-${Date.now()}`,
      userId: "usr-admin-1",
      title: `Pelunasan PayLater via Ketua Kelas (${className})`,
      message: `${leader.fullName} menerima pembayaran PayLater Rp${applied.toLocaleString("id-ID")} dari ${target.fullName}. Nominal otomatis masuk Tagihan Kelas ${className} ke Koperasi (tenggat ${dueDays} hari).`,
      type: "info",
      createdAt: now,
    });

    const billing = this.getClassBilling(className);
    const isSettled = (repayResult.payLater?.usedAmount ?? 0) === 0;

    return {
      success: true,
      message: isSettled
        ? `Pelunasan PayLater ${target.fullName} (Rp${applied.toLocaleString("id-ID")}) berhasil! Nominal masuk tagihan kelas ke Koperasi (tenggat ${dueDays} hari).`
        : `Cicilan PayLater ${target.fullName} Rp${applied.toLocaleString("id-ID")} diterima! Sisa tagihan: Rp${(repayResult.payLater?.usedAmount ?? 0).toLocaleString("id-ID")}. Masuk tagihan kelas ke Koperasi.`,
      payLater: repayResult.payLater,
      billing,
    };
  }

  adjustStudentPayLaterDays(
    studentId: string,
    deltaDays: number
  ): { success: boolean; message: string; payLater?: StudentPayLaterStatus } {
    this.ensurePayLaterState();
    const student = this.getUserById(studentId);
    if (!student || student.role !== "student") {
      return { success: false, message: "Siswa tidak ditemukan." };
    }

    const current = this.getStudentPayLater(student.id);
    if (current.usedAmount <= 0 || !current.dueAt) {
      return { success: false, message: "Siswa belum memiliki tagihan PayLater aktif." };
    }

    const nextDays = Math.max(1, Math.min(30, current.currentDueDays + deltaDays));
    const currentDueMs = new Date(current.dueAt).getTime();
    const nextDueMs = Math.max(
      Date.now() + 60 * 60 * 1000,
      currentDueMs + deltaDays * 24 * 60 * 60 * 1000
    );

    const updatedRecord: StudentPayLaterRecord = {
      studentId: student.id,
      usedAmount: current.usedAmount,
      borrowCount: current.borrowCount,
      currentDueDays: nextDays,
      dueAt: new Date(nextDueMs).toISOString(),
      isLimitLocked: current.isLimitLocked,
      cooldownUntil: null,
      updatedAt: new Date().toISOString(),
    };
    this.payLaterRecords.set(student.id, updatedRecord);

    this.payLaterLogs.unshift({
      id: `pllog-${Date.now()}`,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId || "-",
      className: student.className || "-",
      action: "adjust_days",
      amount: 0,
      remainingAfter: current.usedAmount,
      note: `Admin mengubah batas hari PayLater (${deltaDays > 0 ? `+${deltaDays}` : deltaDays} hari → ${nextDays} hari).`,
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: `Batas pembayaran PayLater ${student.fullName} diubah menjadi ${nextDays} hari.`,
      payLater: this.getStudentPayLater(student.id),
    };
  }

  updateStudentPayLaterDays(
    studentId: string,
    settings: {
      baseDueDays: number;
      reducedDueDays: number;
      minDueDays: number;
      activeDueDays?: number;
    }
  ): { success: boolean; message: string; payLater?: StudentPayLaterStatus } {
    this.ensurePayLaterState();
    const student = this.getUserById(studentId);
    if (!student || student.role !== "student") {
      return { success: false, message: "Siswa tidak ditemukan." };
    }

    const current = this.getStudentPayLater(student.id);
    const baseDueDays = Math.max(1, Math.min(30, Math.floor(settings.baseDueDays)));
    const minDueDays = Math.max(1, Math.min(baseDueDays, Math.floor(settings.minDueDays)));
    const reducedDueDays = Math.max(
      minDueDays,
      Math.min(baseDueDays, Math.floor(settings.reducedDueDays))
    );

    let nextCurrentDueDays = current.usedAmount > 0 ? current.currentDueDays : baseDueDays;
    let nextDueAt = current.dueAt;

    if (current.usedAmount > 0 && settings.activeDueDays !== undefined) {
      const clampedActive = Math.max(1, Math.min(30, Math.floor(settings.activeDueDays)));
      const deltaDays = clampedActive - current.currentDueDays;
      nextCurrentDueDays = clampedActive;
      const baseMs = current.dueAt ? new Date(current.dueAt).getTime() : Date.now();
      nextDueAt = new Date(
        Math.max(Date.now() + 60 * 60 * 1000, baseMs + deltaDays * 24 * 60 * 60 * 1000)
      ).toISOString();
    }

    const updatedRecord: StudentPayLaterRecord = {
      studentId: student.id,
      usedAmount: current.usedAmount,
      borrowCount: current.borrowCount,
      currentDueDays: nextCurrentDueDays,
      customBaseDueDays: baseDueDays,
      customReducedDueDays: reducedDueDays,
      customMinDueDays: minDueDays,
      dueAt: nextDueAt,
      isLimitLocked: current.isLimitLocked,
      cooldownUntil: current.cooldownUntil,
      updatedAt: new Date().toISOString(),
    };

    this.payLaterRecords.set(student.id, updatedRecord);

    this.payLaterLogs.unshift({
      id: `pllog-${Date.now()}`,
      studentId: student.id,
      studentName: student.fullName,
      studentNis: student.studentId || "-",
      className: student.className || "-",
      action: "adjust_days",
      amount: 0,
      remainingAfter: current.usedAmount,
      note: `Admin mengatur batas hari PayLater khusus ${student.fullName}: awal ${baseDueDays} hari, nambah ${reducedDueDays} hari, min ${minDueDays} hari.`,
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: `Pengaturan batas hari PayLater untuk ${student.fullName} berhasil disimpan!`,
      payLater: this.getStudentPayLater(student.id),
    };
  }
}

// Global singleton pattern to prevent resets during HMR in Next.js development
declare global {
  // eslint-disable-next-line no-var
  var __kantinpayStore: DataStore | undefined;
}

const existingStore = global.__kantinpayStore;
if (existingStore) {
  // Always refresh prototype on HMR so newly added methods are immediately available
  Object.setPrototypeOf(existingStore, DataStore.prototype);
}
export const store =
  existingStore &&
  typeof existingStore.syncSeedData === "function" &&
  typeof existingStore.getClassBilling === "function"
    ? existingStore
    : new DataStore();

store.syncSeedData();

if (process.env.NODE_ENV !== "production") {
  global.__kantinpayStore = store;
}


