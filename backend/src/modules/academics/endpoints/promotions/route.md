# Promotions Endpoint — /v1/academics/promotions/bulk-promote
Bulk-promote students from one class-section to another across academic years.
Permission: `academics.promotion.manage`

## POST /v1/academics/promotions/bulk-promote
Body: { from_academic_year_id, to_academic_year_id, from_class_section_id, to_class_section_id, student_ids[] }
Response: { promoted, failed, errors[] }

Note: This endpoint is a stub in Phase 2.1 — it validates inputs and returns a plan.
Full enrollment record updates happen when the Students module is complete.
