CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE "Booking" ADD CONSTRAINT no_overlap
  EXCLUDE USING gist ("equipmentId" WITH =, daterange("startDate", "endDate", '[]') WITH &&)
  WHERE (status IN ('ACCEPTED', 'PAID', 'HANDED_OVER'));
