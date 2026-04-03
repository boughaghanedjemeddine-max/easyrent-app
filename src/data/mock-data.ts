export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  plate: string;
  category: 'Economy' | 'Compact' | 'SUV' | 'Luxury' | 'Van';
  status: 'available' | 'rented' | 'maintenance';
  dailyRate: number;
  mileage: number;
  fuelType: string;
  insuranceExpiry: string;
  image?: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  licenseNo: string;
  totalRentals: number;
  blacklisted: boolean;
  joinDate: string;
}

export interface Rental {
  id: string;
  clientId: string;
  clientName: string;
  vehicleId: string;
  vehicleName: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'overdue';
  totalAmount: number;
  paidAmount: number;
  paymentMethod: 'cash' | 'card' | 'transfer';
}

export interface Reservation {
  id: string;
  clientName: string;
  vehicleName: string;
  startDate: string;
  endDate: string;
  status: 'confirmed' | 'pending' | 'cancelled';
}

export const vehicles: Vehicle[] = [
  { id: 'v1', brand: 'Toyota', model: 'Corolla', year: 2023, plate: 'A-1234-B', category: 'Compact', status: 'available', dailyRate: 45, mileage: 12400, fuelType: 'Gasoline', insuranceExpiry: '2026-06-15' },
  { id: 'v2', brand: 'Hyundai', model: 'Tucson', year: 2024, plate: 'C-5678-D', category: 'SUV', status: 'rented', dailyRate: 75, mileage: 5200, fuelType: 'Diesel', insuranceExpiry: '2026-09-20' },
  { id: 'v3', brand: 'Mercedes', model: 'C-Class', year: 2023, plate: 'E-9012-F', category: 'Luxury', status: 'available', dailyRate: 120, mileage: 8900, fuelType: 'Gasoline', insuranceExpiry: '2026-03-10' },
  { id: 'v4', brand: 'Renault', model: 'Clio', year: 2022, plate: 'G-3456-H', category: 'Economy', status: 'maintenance', dailyRate: 30, mileage: 34500, fuelType: 'Gasoline', insuranceExpiry: '2026-05-01' },
  { id: 'v5', brand: 'Peugeot', model: '3008', year: 2024, plate: 'I-7890-J', category: 'SUV', status: 'rented', dailyRate: 70, mileage: 3100, fuelType: 'Diesel', insuranceExpiry: '2027-01-15' },
  { id: 'v6', brand: 'Volkswagen', model: 'Golf', year: 2023, plate: 'K-1122-L', category: 'Compact', status: 'available', dailyRate: 50, mileage: 15600, fuelType: 'Gasoline', insuranceExpiry: '2026-08-22' },
  { id: 'v7', brand: 'BMW', model: 'X3', year: 2024, plate: 'M-3344-N', category: 'Luxury', status: 'available', dailyRate: 110, mileage: 2800, fuelType: 'Diesel', insuranceExpiry: '2027-02-28' },
  { id: 'v8', brand: 'Dacia', model: 'Logan', year: 2022, plate: 'O-5566-P', category: 'Economy', status: 'rented', dailyRate: 25, mileage: 45200, fuelType: 'Gasoline', insuranceExpiry: '2026-04-18' },
  { id: 'v9', brand: 'Citroën', model: 'Berlingo', year: 2023, plate: 'Q-7788-R', category: 'Van', status: 'available', dailyRate: 55, mileage: 18300, fuelType: 'Diesel', insuranceExpiry: '2026-11-05' },
  { id: 'v10', brand: 'Kia', model: 'Sportage', year: 2024, plate: 'S-9900-T', category: 'SUV', status: 'available', dailyRate: 65, mileage: 4700, fuelType: 'Hybrid', insuranceExpiry: '2027-03-12' },
];

export const clients: Client[] = [
  { id: 'c1', name: 'Ahmed Benali', phone: '+213 555 0101', email: 'ahmed.b@email.com', licenseNo: 'DL-20180234', totalRentals: 12, blacklisted: false, joinDate: '2023-03-15' },
  { id: 'c2', name: 'Fatima Zerhouni', phone: '+213 555 0202', email: 'fatima.z@email.com', licenseNo: 'DL-20190567', totalRentals: 8, blacklisted: false, joinDate: '2023-06-22' },
  { id: 'c3', name: 'Karim Hadj', phone: '+213 555 0303', email: 'karim.h@email.com', licenseNo: 'DL-20170891', totalRentals: 3, blacklisted: true, joinDate: '2024-01-10' },
  { id: 'c4', name: 'Sara Mokrani', phone: '+213 555 0404', email: 'sara.m@email.com', licenseNo: 'DL-20201234', totalRentals: 15, blacklisted: false, joinDate: '2022-11-05' },
  { id: 'c5', name: 'Youcef Amrani', phone: '+213 555 0505', email: 'youcef.a@email.com', licenseNo: 'DL-20160456', totalRentals: 6, blacklisted: false, joinDate: '2024-04-18' },
  { id: 'c6', name: 'Nadia Bouzid', phone: '+213 555 0606', email: 'nadia.b@email.com', licenseNo: 'DL-20210789', totalRentals: 2, blacklisted: false, joinDate: '2025-01-07' },
];

export const rentals: Rental[] = [
  { id: 'r1', clientId: 'c1', clientName: 'Ahmed Benali', vehicleId: 'v2', vehicleName: 'Hyundai Tucson', startDate: '2026-02-10', endDate: '2026-02-17', status: 'active', totalAmount: 525, paidAmount: 525, paymentMethod: 'card' },
  { id: 'r2', clientId: 'c2', clientName: 'Fatima Zerhouni', vehicleId: 'v5', vehicleName: 'Peugeot 3008', startDate: '2026-02-08', endDate: '2026-02-15', status: 'active', totalAmount: 490, paidAmount: 300, paymentMethod: 'cash' },
  { id: 'r3', clientId: 'c4', clientName: 'Sara Mokrani', vehicleId: 'v8', vehicleName: 'Dacia Logan', startDate: '2026-02-01', endDate: '2026-02-10', status: 'overdue', totalAmount: 225, paidAmount: 225, paymentMethod: 'transfer' },
  { id: 'r4', clientId: 'c5', clientName: 'Youcef Amrani', vehicleId: 'v1', vehicleName: 'Toyota Corolla', startDate: '2026-01-20', endDate: '2026-01-30', status: 'completed', totalAmount: 450, paidAmount: 450, paymentMethod: 'card' },
  { id: 'r5', clientId: 'c1', clientName: 'Ahmed Benali', vehicleId: 'v3', vehicleName: 'Mercedes C-Class', startDate: '2026-01-15', endDate: '2026-01-22', status: 'completed', totalAmount: 840, paidAmount: 840, paymentMethod: 'card' },
  { id: 'r6', clientId: 'c6', clientName: 'Nadia Bouzid', vehicleId: 'v6', vehicleName: 'VW Golf', startDate: '2026-01-05', endDate: '2026-01-12', status: 'completed', totalAmount: 350, paidAmount: 350, paymentMethod: 'cash' },
];

export const reservations: Reservation[] = [
  { id: 'res1', clientName: 'Ahmed Benali', vehicleName: 'Mercedes C-Class', startDate: '2026-02-20', endDate: '2026-02-25', status: 'confirmed' },
  { id: 'res2', clientName: 'Nadia Bouzid', vehicleName: 'Kia Sportage', startDate: '2026-02-18', endDate: '2026-02-22', status: 'pending' },
  { id: 'res3', clientName: 'Sara Mokrani', vehicleName: 'Toyota Corolla', startDate: '2026-02-22', endDate: '2026-02-28', status: 'confirmed' },
  { id: 'res4', clientName: 'Youcef Amrani', vehicleName: 'BMW X3', startDate: '2026-03-01', endDate: '2026-03-07', status: 'pending' },
];

export const revenueData = [
  { day: 'Mon', revenue: 1250, rentals: 4 },
  { day: 'Tue', revenue: 980, rentals: 3 },
  { day: 'Wed', revenue: 1580, rentals: 5 },
  { day: 'Thu', revenue: 1340, rentals: 4 },
  { day: 'Fri', revenue: 2100, rentals: 7 },
  { day: 'Sat', revenue: 2450, rentals: 8 },
  { day: 'Sun', revenue: 1890, rentals: 6 },
];

export const monthlyRevenue = [
  { month: 'Sep', revenue: 12400 },
  { month: 'Oct', revenue: 15800 },
  { month: 'Nov', revenue: 13200 },
  { month: 'Dec', revenue: 18500 },
  { month: 'Jan', revenue: 16700 },
  { month: 'Feb', revenue: 11590 },
];

export const categoryRevenue = [
  { name: 'Economy', value: 8500, fill: 'hsl(210, 100%, 56%)' },
  { name: 'Compact', value: 12300, fill: 'hsl(152, 69%, 41%)' },
  { name: 'SUV', value: 18900, fill: 'hsl(38, 92%, 50%)' },
  { name: 'Luxury', value: 15400, fill: 'hsl(280, 65%, 60%)' },
  { name: 'Van', value: 4200, fill: 'hsl(0, 72%, 51%)' },
];

export const paymentMethodData = [
  { name: 'Cash', value: 35, fill: 'hsl(152, 69%, 41%)' },
  { name: 'Card', value: 45, fill: 'hsl(210, 100%, 56%)' },
  { name: 'Transfer', value: 20, fill: 'hsl(38, 92%, 50%)' },
];

export const vehicleUtilization = [
  { name: 'Corolla', utilization: 78 },
  { name: 'Tucson', utilization: 92 },
  { name: 'C-Class', utilization: 65 },
  { name: 'Clio', utilization: 85 },
  { name: '3008', utilization: 88 },
  { name: 'Golf', utilization: 55 },
  { name: 'X3', utilization: 42 },
  { name: 'Logan', utilization: 95 },
];
