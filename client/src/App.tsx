
import { Suspense } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import {
  AdminLayout,
  PublicLayout,
  UserLayout,
} from './components/layouts/AppLayouts'
import {
  NotFoundPage,
  UnauthorizedPage,
} from './pages/RoutePages'
import { AddEventPage, EditEventPage } from './pages/admin/AdminEventPages'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AccountPage from './pages/AccountPage'
import DashboardPage from './pages/DashboardPage'
import EventDetailsPage from './pages/EventDetailsPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import MyTicketsPage from './pages/MyTicketsPage'
import PaymentSuccessPage from './pages/PaymentSuccessPage'
import SignupPage from './pages/SignupPage'
import {
  AdminRoute,
  ProtectedRoute,
  PublicRoute,
  RouteLoading,
} from './routes/RouteGuards'

const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: 'login',
        element: (
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        ),
      },
      {
        path: 'signup',
        element: (
          <PublicRoute>
            <SignupPage />
          </PublicRoute>
        ),
      },
    ],
  },
  {
    element: <ProtectedRoute requiredRole="USER" />,
    children: [
      {
        element: <UserLayout />,
        children: [
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'events/:id', element: <EventDetailsPage /> },
          { path: 'payment/success', element: <PaymentSuccessPage /> },
          { path: 'my-tickets', element: <MyTicketsPage /> },
          { path: 'account', element: <AccountPage /> },
        ],
      },
    ],
  },
  {
    element: <AdminRoute />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { path: 'admin/dashboard', element: <AdminDashboardPage /> },
          { path: 'admin/events/new', element: <AddEventPage /> },
          { path: 'admin/events/:id/edit', element: <EditEventPage /> },
        ],
      },
    ],
  },
  { path: '/unauthorized', element: <UnauthorizedPage /> },
  { path: '*', element: <NotFoundPage /> },
])

function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<RouteLoading />}>
        <RouterProvider router={router} />
      </Suspense>
    </AuthProvider>
  )
}

export default App
