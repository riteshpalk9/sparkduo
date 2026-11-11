# SparkDuo — Features Roadmap & Future Wishlist

This document tracks upcoming features, architectural improvements, and backlog items for SparkDuo. Check items off as they are implemented and verified.

---

## 🎯 Planned Features

### 1. Admin Dashboard
- [ ] **Admin Dashboard Core**
  - [ ] **Authentication & Role-Based Access Control (RBAC)**: Secure admin-only routes and permissions (e.g. `ADMIN` / `SUPERADMIN` role).
  - [ ] **User Management**:
    - [ ] View, filter, search, and paginate all users.
    - [ ] Bulk user upload / import (via CSV / JSON).
    - [ ] Ban, suspend, or verify user profiles.
  - [ ] **Data Management**:
    - [ ] Seed data injection and mock profile generator.
    - [ ] Uploading system configurations and global application assets.
  - [ ] **Matching Algorithm Controls**:
    - [ ] Trigger manual batch matching runs on demand.
    - [ ] Inspect compatibility scores and algorithm decision trees.
    - [ ] Tune matching parameters, weights, and criteria thresholds dynamically.
  - [ ] **System Metrics & Monitoring**:
    - [ ] View active sessions, active chats, scheduled dates, and real-time stats.
    - [ ] Error logging and audit trails for administrative actions.

---

### 2. S3-Compatible Object Storage
- [ ] **Cloud / Object Storage Integration (AWS S3 / Cloudflare R2 / MinIO)**
  - [ ] **Storage Client Configuration**:
    - [ ] Environment variable configuration for bucket, endpoint, region, access keys, and public CDN URL.
    - [ ] Local development fallback support (e.g., local MinIO or disk-backed mock).
  - [ ] **Media Upload Pipeline**:
    - [ ] Secure upload endpoints with pre-signed URLs or direct streaming.
    - [ ] Support for user photos, profile gallery, video clips, and voice/music snippets.
    - [ ] Server-side MIME type verification, file size limits, and sanitization.
  - [ ] **Media Optimization & Delivery**:
    - [ ] Automatic image compression, thumbnail generation, and responsive sizing.
    - [ ] Content Delivery Network (CDN) integration for fast global access.
  - [ ] **Lifecycle & Cleanup**:
    - [ ] Garbage collection / deletion of orphaned files when users replace or delete photos/videos.

---

## 📋 Future Backlog (Ideas & Proposals)
<!-- Add new feature requests below with `- [ ]` checkboxes -->

- [ ] **different access for different roles user, dev, admin, superadmin**
  - [ ] **we will have a check based features which will be turned on and off on superadmin**

