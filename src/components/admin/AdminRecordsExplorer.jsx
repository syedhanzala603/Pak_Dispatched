import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  Card,
  ComplaintPriorityBadge,
  ComplaintStatusBadge,
  ShipmentStatus,
  VerificationBadge,
} from '../ui/index.js';

function EmptyRecordsState({ title, detail }) {
  return (
    <div className="p-10 text-center space-y-1.5">
      <p className="text-sm font-semibold text-[#0B192C]">{title}</p>
      <p className="text-xs text-[#64748B]">{detail}</p>
    </div>
  );
}

export function AdminRecordsExplorer({ activeSection, overview, loading }) {
  const [query, setQuery] = useState('');
  const [fleetView, setFleetView] = useState('vehicles');

  const q = query.trim().toLowerCase();

  const filteredUsers = useMemo(() => {
    const list = overview?.users || [];
    if (!q) return list;
    return list.filter(
      (u) =>
        u.code.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.companyName.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.ntnNumber.toLowerCase().includes(q)
    );
  }, [overview?.users, q]);

  const filteredLoads = useMemo(() => {
    const list = overview?.loads || [];
    if (!q) return list;
    return list.filter(
      (l) =>
        l.code.toLowerCase().includes(q) ||
        l.shipperName.toLowerCase().includes(q) ||
        l.corridor.toLowerCase().includes(q) ||
        l.cargoCategory.toLowerCase().includes(q) ||
        l.status.toLowerCase().includes(q)
    );
  }, [overview?.loads, q]);

  const filteredBids = useMemo(() => {
    const list = overview?.bids || [];
    if (!q) return list;
    return list.filter(
      (b) =>
        b.code.toLowerCase().includes(q) ||
        b.loadCode.toLowerCase().includes(q) ||
        b.carrierName.toLowerCase().includes(q) ||
        b.route.toLowerCase().includes(q) ||
        b.status.toLowerCase().includes(q)
    );
  }, [overview?.bids, q]);

  const filteredShipments = useMemo(() => {
    const list = overview?.shipments || [];
    if (!q) return list;
    return list.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.loadCode.toLowerCase().includes(q) ||
        s.carrierCompanyName.toLowerCase().includes(q) ||
        s.driverName.toLowerCase().includes(q) ||
        s.vehiclePlate.toLowerCase().includes(q) ||
        s.route.toLowerCase().includes(q)
    );
  }, [overview?.shipments, q]);

  const filteredVehicles = useMemo(() => {
    const list = overview?.vehicles || [];
    if (!q) return list;
    return list.filter(
      (v) =>
        v.code.toLowerCase().includes(q) ||
        v.registration.toLowerCase().includes(q) ||
        v.carrierCompany.toLowerCase().includes(q) ||
        v.truckType.toLowerCase().includes(q) ||
        v.homeHub.toLowerCase().includes(q)
    );
  }, [overview?.vehicles, q]);

  const filteredDrivers = useMemo(() => {
    const list = overview?.drivers || [];
    if (!q) return list;
    return list.filter(
      (d) =>
        d.code.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.carrierCompany.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q) ||
        d.city.toLowerCase().includes(q)
    );
  }, [overview?.drivers, q]);

  const filteredComplaints = useMemo(() => {
    const list = overview?.complaints || [];
    if (!q) return list;
    return list.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.organizationName.toLowerCase().includes(q) ||
        c.submittedBy.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q)
    );
  }, [overview?.complaints, q]);

  const filteredInquiries = useMemo(() => {
    const list = overview?.contactInquiries || [];
    if (!q) return list;
    return list.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.email.toLowerCase().includes(q) ||
        i.city.toLowerCase().includes(q) ||
        i.message.toLowerCase().includes(q)
    );
  }, [overview?.contactInquiries, q]);

  const SECTION_META = {
    users: {
      title: 'Registered Accounts (users)',
      subtitle: 'All shipper, carrier, and administrator accounts stored in Cloud SQL',
      count: filteredUsers.length,
    },
    loads: {
      title: 'Freight Loads (loads)',
      subtitle: 'Posted shipments, budgets, assigned carriers, and delivery status',
      count: filteredLoads.length,
    },
    bids: {
      title: 'Carrier Bids (bids)',
      subtitle: 'Submitted PKR freight quotes across open and booked loads',
      count: filteredBids.length,
    },
    shipments: {
      title: 'Active & Completed Shipments (shipments)',
      subtitle: 'Live corridor checkpoints, assigned drivers, plates, and booking amounts',
      count: filteredShipments.length,
    },
    fleet: {
      title:
        fleetView === 'vehicles'
          ? 'Registered Fleet Vehicles (vehicles)'
          : 'Registered Drivers (drivers)',
      subtitle: 'Carrier trucks and HTV-licensed drivers registered on the platform',
      count: fleetView === 'vehicles' ? filteredVehicles.length : filteredDrivers.length,
    },
    complaints: {
      title: 'Support & Dispute Tickets (complaints)',
      subtitle: 'Shipper and carrier complaints, priority levels, and resolution state',
      count: filteredComplaints.length,
    },
    inquiries: {
      title: 'Public Contact Inquiries (contact_inquiries)',
      subtitle: 'Enterprise and support messages submitted from the Contact page',
      count: filteredInquiries.length,
    },
  };

  const meta = SECTION_META[activeSection] || SECTION_META.users;

  return (
    <Card padding="none" className="overflow-hidden">
      {/* Toolbar Header */}
      <div className="px-5 py-4 border-b border-[#E2E8F0] bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-base font-bold text-[#0B192C]">
              {meta.title}
            </h2>
            <span className="font-mono text-xs font-bold text-[#B47B14] tabular-nums">
              {meta.count} records
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-0.5">{meta.subtitle}</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {activeSection === 'fleet' ? (
            <div className="flex items-center gap-1 bg-[#F4F6F8] p-1 rounded-lg border border-[#D8E0E8]">
              <button
                type="button"
                onClick={() => setFleetView('vehicles')}
                className={[
                  'px-3 py-1 rounded-md text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap',
                  fleetView === 'vehicles'
                    ? 'bg-white text-[#0B192C] border border-[#CBD5E1] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0B192C]',
                ].join(' ')}
              >
                Vehicles ({overview?.vehicles?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setFleetView('drivers')}
                className={[
                  'px-3 py-1 rounded-md text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap',
                  fleetView === 'drivers'
                    ? 'bg-white text-[#0B192C] border border-[#CBD5E1] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0B192C]',
                ].join(' ')}
              >
                Drivers ({overview?.drivers?.length || 0})
              </button>
            </div>
          ) : null}

          <div className="relative">
            <Search
              className="h-3.5 w-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter records..."
              aria-label="Filter database records"
              className="h-9 w-full sm:w-64 rounded-lg border border-[#CBD5E1] bg-white pl-8 pr-3 text-xs text-[#0F1E33] placeholder:text-[#94A3B8] focus:border-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#0B192C]/10 transition-all duration-150"
            />
          </div>
        </div>
      </div>

      {loading && !overview ? (
        <div className="p-10 text-center text-xs text-[#64748B]">
          Loading Cloud SQL table records...
        </div>
      ) : activeSection === 'users' ? (
        filteredUsers.length === 0 ? (
          <EmptyRecordsState
            title="No user accounts found"
            detail="New Shippers and Carriers appear here immediately after signing up."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Email</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Role</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Company</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">City</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Auth</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Verification</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      {u.code}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#0B192C] whitespace-nowrap">
                      {u.email}
                    </td>
                    <td className="py-2.5 px-4 capitalize font-semibold text-[#0F1E33] whitespace-nowrap">
                      {u.role}
                    </td>
                    <td className="py-2.5 px-4 text-[#0F1E33] max-w-[200px] truncate">
                      {u.companyName}
                    </td>
                    <td className="py-2.5 px-4 text-[#475569] whitespace-nowrap">{u.city}</td>
                    <td className="py-2.5 px-4 font-mono text-[#64748B] whitespace-nowrap">
                      {u.authProvider}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      {u.isAdmin ? (
                        <span className="font-semibold text-[#0B192C]">Platform Admin</span>
                      ) : (
                        <VerificationBadge status={u.verificationStatus} compact variant="inline" />
                      )}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#64748B] whitespace-nowrap tabular-nums">
                      {u.createdAt || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : activeSection === 'loads' ? (
        filteredLoads.length === 0 ? (
          <EmptyRecordsState
            title="No freight loads found"
            detail="Loads posted by shippers will appear in this table."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">Load ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Shipper</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Corridor</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Cargo</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Weight</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Budget (PKR)</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Carrier</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredLoads.map((l) => (
                  <tr key={l.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      {l.code}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#0B192C] max-w-[190px] truncate">
                      {l.shipperName}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-[#0B192C] whitespace-nowrap">
                      {l.corridor}
                    </td>
                    <td className="py-2.5 px-4 text-[#475569] max-w-[160px] truncate">
                      {l.cargoCategory}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-[#0F1E33] whitespace-nowrap tabular-nums">
                      {l.cargoWeight} T
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-[#0B192C] whitespace-nowrap tabular-nums">
                      {Number(l.budgetPkr).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-[#475569] max-w-[170px] truncate">
                      {l.assignedCarrier}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <ShipmentStatus status={l.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : activeSection === 'bids' ? (
        filteredBids.length === 0 ? (
          <EmptyRecordsState
            title="No carrier bids found"
            detail="Bids submitted by carriers on open loads will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">Bid ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Load</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Route</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Carrier</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Offered (PKR)</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Transit</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredBids.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      {b.code}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#0B192C] whitespace-nowrap tabular-nums">
                      {b.loadCode}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#0B192C] whitespace-nowrap">
                      {b.route}
                    </td>
                    <td className="py-2.5 px-4 text-[#0F1E33] max-w-[180px] truncate">
                      {b.carrierName}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-[#0B192C] whitespace-nowrap tabular-nums">
                      {Number(b.bidAmountPkr).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-[#475569] whitespace-nowrap">
                      {b.transitEstimate}
                    </td>
                    <td className="py-2.5 px-4 font-semibold whitespace-nowrap">
                      <span
                        className={
                          b.status === 'Accepted'
                            ? 'text-[#0F766E]'
                            : b.status === 'Declined'
                            ? 'text-[#B91C1C]'
                            : 'text-[#B45309]'
                        }
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#64748B] whitespace-nowrap tabular-nums">
                      {b.createdAt || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : activeSection === 'shipments' ? (
        filteredShipments.length === 0 ? (
          <EmptyRecordsState
            title="No shipments found"
            detail="Confirmed dispatches and delivered consignments appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">Shipment ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Load</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Corridor</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Carrier &amp; Plate</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Checkpoint</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Progress</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Booking (PKR)</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredShipments.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      {s.code}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#0B192C] whitespace-nowrap tabular-nums">
                      {s.loadCode}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-[#0B192C] whitespace-nowrap">
                      {s.route}
                    </td>
                    <td className="py-2.5 px-4 text-[#0F1E33] max-w-[200px] truncate">
                      {s.carrierCompanyName} · {s.vehiclePlate}
                    </td>
                    <td className="py-2.5 px-4 text-[#475569] max-w-[200px] truncate">
                      {s.currentCheckpoint}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-[#0B192C] whitespace-nowrap tabular-nums">
                      {s.progressPercent}%
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-[#0B192C] whitespace-nowrap tabular-nums">
                      {Number(s.bookingAmountPkr).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <ShipmentStatus status={s.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : activeSection === 'fleet' ? (
        fleetView === 'vehicles' ? (
          filteredVehicles.length === 0 ? (
            <EmptyRecordsState
              title="No vehicles registered"
              detail="Carrier fleet vehicles appear here once added in the Carrier Portal."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                    <th className="py-2.5 px-4 whitespace-nowrap">Code</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Registration</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Carrier Company</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Route Permit &amp; Expiry</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Capacity</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Docs</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">KYC Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-xs">
                  {filteredVehicles.map((v) => (
                    <tr key={v.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                        {v.code}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-bold text-[#0B192C] whitespace-nowrap">
                        {v.registration}
                        <span className="block font-sans font-normal text-[11px] text-[#64748B]">
                          {v.truckType}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-[#0F1E33] max-w-[190px] truncate">
                        {v.carrierCompany}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[#475569] whitespace-nowrap tabular-nums">
                        {v.routePermitNumber || '—'}
                        <span className="block text-[11px] text-[#64748B]">
                          Exp: {v.fitnessExpiry || '—'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-[#0F1E33] whitespace-nowrap tabular-nums">
                        {v.capacityTons} T
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className={v.hasDocs ? 'text-[#0F766E] font-semibold' : 'text-[#64748B]'}>
                          {v.hasDocs ? 'Uploaded' : 'Missing'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <VerificationBadge status={v.kycStatus || 'Unverified'} compact variant="inline" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredDrivers.length === 0 ? (
          <EmptyRecordsState
            title="No drivers registered"
            detail="Carrier drivers appear here once added in the Carrier Portal."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">Code</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Driver Name</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Carrier Company</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">CNIC &amp; Phone</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">HTV License</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Docs</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">KYC Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredDrivers.map((d) => (
                  <tr key={d.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      {d.code}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-[#0B192C] whitespace-nowrap">
                      {d.name}
                      <span className="block text-[11px] font-normal text-[#64748B]">
                        {d.city} · {d.assignedVehicle}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-[#0F1E33] max-w-[180px] truncate">
                      {d.carrierCompany}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#475569] whitespace-nowrap tabular-nums">
                      {d.cnicNumber || '—'}
                      <span className="block text-[11px] text-[#64748B]">{d.phone}</span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#475569] whitespace-nowrap tabular-nums">
                      {d.licenseNumber || '—'}
                      <span className="block text-[11px] text-[#64748B]">
                        Exp: {d.licenseExpiry || '—'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className={d.hasDocs ? 'text-[#0F766E] font-semibold' : 'text-[#64748B]'}>
                        {d.hasDocs ? 'Uploaded' : 'Missing'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <VerificationBadge status={d.kycStatus || 'Unverified'} compact variant="inline" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : activeSection === 'complaints' ? (
        filteredComplaints.length === 0 ? (
          <EmptyRecordsState
            title="No complaints logged"
            detail="Support tickets and shipment disputes submitted by users will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                  <th className="py-2.5 px-4 whitespace-nowrap">Ticket</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Organization</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Category</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Subject</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Priority</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {filteredComplaints.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                      {c.code}
                    </td>
                    <td className="py-2.5 px-4 text-[#0B192C] max-w-[190px] truncate">
                      <span className="font-semibold">{c.organizationName}</span>
                      <span className="block text-[11px] text-[#64748B] capitalize">
                        {c.accountType} · {c.submittedBy}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-[#475569] whitespace-nowrap">
                      {c.category}
                    </td>
                    <td className="py-2.5 px-4 text-[#0F1E33] max-w-[260px] truncate">
                      {c.subject}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <ComplaintPriorityBadge priority={c.priority} />
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <ComplaintStatusBadge status={c.status} />
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#64748B] whitespace-nowrap tabular-nums">
                      {c.submittedAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : filteredInquiries.length === 0 ? (
        <EmptyRecordsState
          title="No contact inquiries yet"
          detail="Messages sent via the public Contact page will appear here."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-xs font-semibold text-[#475569]">
                <th className="py-2.5 px-4 whitespace-nowrap">ID</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Sender</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Email &amp; Phone</th>
                <th className="py-2.5 px-4 whitespace-nowrap">City</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Message</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-xs">
              {filteredInquiries.map((inq) => (
                <tr key={inq.id} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-2.5 px-4 font-mono font-semibold text-[#B47B14] whitespace-nowrap tabular-nums">
                    INQ-{String(inq.id).padStart(4, '0')}
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-[#0B192C] whitespace-nowrap">
                    {inq.name}
                  </td>
                  <td className="py-2.5 px-4 text-[#0F1E33] whitespace-nowrap">
                    <span>{inq.email}</span>
                    <span className="block font-mono text-[11px] text-[#64748B] tabular-nums">
                      {inq.phone}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-[#475569] whitespace-nowrap">{inq.city}</td>
                  <td className="py-2.5 px-4 text-[#475569] max-w-[340px]">
                    <p className="line-clamp-2">{inq.message}</p>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#64748B] whitespace-nowrap tabular-nums">
                    {inq.createdAt || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
