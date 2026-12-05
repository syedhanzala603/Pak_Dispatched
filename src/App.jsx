import {useEffect, useState} from 'react';
import {BrowserRouter, Navigate, Route, Routes} from 'react-router-dom';
import {ProtectedRoute, RoleGuard, AdminGuard} from './components/auth/index.js';
import {
  CarrierDashboardLayout,
  MainLayout,
  ShipperDashboardLayout,
} from './components/layout/index.js';
import {AuthProvider} from './context/AuthContext.jsx';
import {AdminVerificationPage} from './pages/admin/AdminVerificationPage.jsx';
import {AboutPage} from './pages/AboutPage.jsx';
import {ComplaintDetailsPage} from './pages/ComplaintDetailsPage.jsx';
import {ComplaintsCenterPage} from './pages/ComplaintsCenterPage.jsx';
import {ContactPage} from './pages/ContactPage.jsx';
import {ForBusinessesPage} from './pages/ForBusinessesPage.jsx';
import {HomePage} from './pages/HomePage.jsx';
import {SeoManager} from './lib/seo.ts';
import {PublicFindLoadsPage} from './pages/PublicFindLoadsPage.jsx';
import {ShipmentDetailsPage} from './pages/ShipmentDetailsPage.jsx';
import {SignInPage} from './pages/SignInPage.jsx';
import {SignUpPage} from './pages/SignUpPage.jsx';
import {VerificationStatusPage} from './pages/VerificationStatusPage.jsx';
import {
  CarrierActiveBookingsPage,
  CarrierCompletedPage,
  CarrierDriversPage,
  CarrierFindLoadsPage,
  CarrierLoadDetailsPage,
  CarrierMyBidsPage,
  CarrierOverviewPage,
  CarrierProfilePage,
  CarrierVehiclesPage,
} from './pages/carrier/index.js';
import {
  ActiveShipmentsPage,
  MyLoadsPage,
  PostLoadPage,
  ReceivedBidsPage,
  ShipmentHistoryPage,
  ShipperOverviewPage,
  ShipperProfilePage,
} from './pages/shipper/index.js';

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    function handleQuotaExceeded() {
      setMapsQuotaExceeded(true);
    }
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  return (
    <AuthProvider>
      {mapsQuotaExceeded ? (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      ) : null}

      <BrowserRouter>
        <SeoManager />
        <Routes>
          <Route element={<MainLayout />}>
            {/* Public Marketing & Auth Routes */}
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="policies" element={<Navigate to="/about#policies" replace />} />
            <Route path="sign-in" element={<SignInPage />} />
            <Route path="sign-up" element={<SignUpPage />} />
            <Route path="get-started" element={<SignUpPage />} />
            <Route path="become-carrier" element={<SignUpPage defaultAccountType="carrier" />} />
            <Route path="for-businesses" element={<ForBusinessesPage />} />
            <Route path="contact" element={<ContactPage />} />

            {/* Verification Status Tracker (Authenticated, before or after approval) */}
            <Route element={<ProtectedRoute requireVerified={false} />}>
              <Route path="verification-status" element={<VerificationStatusPage />} />
            </Route>

            {/* Protected Marketplace & Shipment Details Routes (Verified Accounts Only) */}
            <Route element={<ProtectedRoute requireVerified />}>
              <Route path="find-loads" element={<PublicFindLoadsPage />} />
              <Route
                path="track"
                element={
                  <ShipmentDetailsPage
                    standalone
                    backTo="/"
                    backLabel="Back to Home"
                  />
                }
              />
              <Route
                path="track/:shipmentId"
                element={
                  <ShipmentDetailsPage
                    standalone
                    backTo="/"
                    backLabel="Back to Home"
                  />
                }
              />
              <Route
                path="shipments/:shipmentId"
                element={
                  <ShipmentDetailsPage
                    standalone
                    backTo="/"
                    backLabel="Back to Home"
                  />
                }
              />
            </Route>

            {/* Protected Platform Admin Verification Portal */}
            <Route element={<AdminGuard />}>
              <Route path="admin" element={<AdminVerificationPage />} />
              <Route path="admin/verification" element={<AdminVerificationPage />} />
            </Route>
          </Route>

          {/* Protected Shipper Dashboard Layout Routes */}
          <Route
            path="dashboard/shipper"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRole="shipper">
                  <ShipperDashboardLayout />
                </RoleGuard>
              </ProtectedRoute>
            }
          >
            <Route index element={<ShipperOverviewPage />} />
            <Route path="post-load" element={<PostLoadPage />} />
            <Route path="my-loads" element={<MyLoadsPage />} />
            <Route path="bids" element={<ReceivedBidsPage />} />
            <Route path="active" element={<ActiveShipmentsPage />} />
            <Route path="history" element={<ShipmentHistoryPage />} />
            <Route
              path="complaints"
              element={<ComplaintsCenterPage accountType="shipper" />}
            />
            <Route
              path="complaints/:complaintId"
              element={<ComplaintDetailsPage accountType="shipper" />}
            />
            <Route path="profile" element={<ShipperProfilePage />} />
            <Route
              path="shipments/:shipmentId"
              element={
                <ShipmentDetailsPage
                  backTo="/dashboard/shipper/active"
                  backLabel="Back to Active Shipments"
                />
              }
            />
          </Route>

          {/* Protected Carrier Dashboard Layout Routes */}
          <Route
            path="dashboard/carrier"
            element={
              <ProtectedRoute>
                <RoleGuard allowedRole="carrier">
                  <CarrierDashboardLayout />
                </RoleGuard>
              </ProtectedRoute>
            }
          >
            <Route index element={<CarrierOverviewPage />} />
            <Route path="find-loads" element={<CarrierFindLoadsPage />} />
            <Route path="loads/:loadId" element={<CarrierLoadDetailsPage />} />
            <Route path="my-bids" element={<CarrierMyBidsPage />} />
            <Route path="bookings" element={<CarrierActiveBookingsPage />} />
            <Route path="completed" element={<CarrierCompletedPage />} />
            <Route path="vehicles" element={<CarrierVehiclesPage />} />
            <Route path="drivers" element={<CarrierDriversPage />} />
            <Route
              path="complaints"
              element={<ComplaintsCenterPage accountType="carrier" />}
            />
            <Route
              path="complaints/:complaintId"
              element={<ComplaintDetailsPage accountType="carrier" />}
            />
            <Route path="profile" element={<CarrierProfilePage />} />
            <Route
              path="shipments/:shipmentId"
              element={
                <ShipmentDetailsPage
                  backTo="/dashboard/carrier/bookings"
                  backLabel="Back to Active Bookings"
                />
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
