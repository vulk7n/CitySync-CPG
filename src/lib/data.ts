// This file now only contains data for the admin dashboard charts,
// as the ticket data is now fetched from Appwrite.

export const reportsOverTime = [
  { date: "Jan", total: 18 },
  { date: "Feb", total: 25 },
  { date: "Mar", total: 32 },
  { date: "Apr", total: 38 },
  { date: "May", total: 45 },
  { date: "Jun", total: 52 },
];

export const reportsByCategory = [
  { category: "Potholes", value: 45, fill: "var(--color-potholes)" },
  { category: "Graffiti", value: 30, fill: "var(--color-graffiti)" },
  { category: "Streetlights", value: 25, fill: "var(--color-streetlights)" },
  { category: "Trash", value: 50, fill: "var(--color-trash)" },
];

export type Responder = {
    id: string;
    name: string;
    department: 'Public Works' | 'Sanitation' | 'Parks & Recreation' | 'Transportation';
    position: string;
    email: string;
    phone: string;
    avatar: string;
}

export const responders: Responder[] = [
    {
        id: 'resp-001',
        name: 'John Davis',
        department: 'Public Works',
        position: 'Roads Crew Chief',
        email: 'john.davis@city.gov',
        phone: '555-0101',
        avatar: '/avatars/01.png'
    },
    {
        id: 'resp-002',
        name: 'Maria Garcia',
        department: 'Sanitation',
        position: 'Graffiti Removal Specialist',
        email: 'maria.garcia@city.gov',
        phone: '555-0102',
        avatar: '/avatars/02.png'
    },
    {
        id: 'resp-003',
        name: 'David Smith',
        department: 'Transportation',
        position: 'Traffic Signal Technician',
        email: 'david.smith@city.gov',
        phone: '555-0103',
        avatar: '/avatars/03.png'
    },
    {
        id: 'resp-004',
        name: 'Linda Wilson',
        department: 'Parks & Recreation',
        position: 'Park Maintenance Supervisor',
        email: 'linda.wilson@city.gov',
        phone: '555-0104',
        avatar: '/avatars/04.png'
    },
     {
        id: 'resp-005',
        name: 'Robert Martinez',
        department: 'Public Works',
        position: 'General Maintenance',
        email: 'robert.martinez@city.gov',
        phone: '555-0105',
        avatar: '/avatars/05.png'
    }
]


export type Ticket = {
    id: string,
    title: string,
    category: 'Pothole' | 'Graffiti' | 'Broken Streetlight' | 'Trash Overflow' | 'Other',
    description: string,
    status: 'open' | 'inprogress' | 'resolved' | 'closed',
    priority: 'Low' | 'Medium' | 'High',
    createdAt: string,
    location: string,
    updates: {
        timestamp: string,
        text: string,
        updatedBy: string
    }[]
}
