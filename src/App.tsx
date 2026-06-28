/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './ThemeContext';
import LandingPage from './pages/LandingPage';
import Onboarding from './pages/Onboarding';
import Home from './pages/Home';
import GarageDetails from './pages/GarageDetails';
import BookingConfirmed from './pages/BookingConfirmed';
import PaymentHistory from './pages/PaymentHistory';
import UserProfile from './pages/UserProfile';
import UserStatus from './pages/UserStatus';
import AdminDashboard from './pages/AdminDashboard';
import AdminHardware from './pages/AdminHardware';
import AdminTransactions from './pages/AdminTransactions';
import AdminMonitor from './pages/AdminMonitor';
import AdminUsers from './pages/AdminUsers';
import Esp32Dummy from './pages/Esp32Dummy';
import PartnerScanQrDummy from './pages/PartnerScanQrDummy';

import PartnerDashboard from './pages/PartnerDashboard';
import PartnerTransactions from './pages/PartnerTransactions';
import PartnerSlots from './pages/PartnerSlots';

import OwnerDashboard from './pages/OwnerDashboard';
import OwnerPartners from './pages/OwnerPartners';
import OwnerFinance from './pages/OwnerFinance';
import OwnerLocations from './pages/OwnerLocations';
import OwnerLocationDetail from './pages/OwnerLocationDetail';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/home" element={<Home />} />
          <Route path="/garage/:id" element={<GarageDetails />} />
          <Route path="/booking-confirmed" element={<BookingConfirmed />} />
          <Route path="/payment-history" element={<PaymentHistory />} />
          <Route path="/user-profile" element={<UserProfile />} />
          <Route path="/user-status" element={<UserStatus />} />
          <Route path="/status" element={<Navigate to="/user-status" replace />} />
          
          {/* Admin Routes */}
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/monitor" element={<AdminMonitor />} />
          <Route path="/admin/transactions" element={<AdminTransactions />} />
          <Route path="/admin/hardware" element={<AdminHardware />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/esp32-dummy" element={<Esp32Dummy />} />
          <Route path="/admin/scan-qr" element={<Navigate to="/partner/scan-qr" replace />} />
          <Route path="/admin/gate-scanner" element={<Navigate to="/partner/scan-qr" replace />} />
          <Route path="/esp32-dummy" element={<Navigate to="/admin/esp32-dummy" replace />} />

          {/* Partner Routes */}
          <Route path="/partner" element={<Navigate to="/partner/dashboard" replace />} />
          <Route path="/partner/dashboard" element={<PartnerDashboard />} />
          <Route path="/partner/transactions" element={<PartnerTransactions />} />
          <Route path="/partner/slots" element={<PartnerSlots />} />
          <Route path="/partner/scan-qr" element={<PartnerScanQrDummy />} />
          <Route path="/partner/gate-scanner" element={<PartnerScanQrDummy />} />

          {/* Owner Routes */}
          <Route path="/owner" element={<Navigate to="/owner/dashboard" replace />} />
          <Route path="/owner/dashboard" element={<OwnerDashboard />} />
          <Route path="/owner/partners" element={<OwnerPartners />} />
          <Route path="/owner/locations" element={<OwnerLocations />} />
          <Route path="/owner/locations/:id" element={<OwnerLocationDetail />} />
          <Route path="/owner/finance" element={<OwnerFinance />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
