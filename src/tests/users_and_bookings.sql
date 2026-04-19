-- Users (passwords match email for login)
CALL add_user(
    in_name     => 'abc',
    in_email    => 'abc@abc.com',
    in_password => 'abc@abc.com',
    in_age      => 18,
    in_mobile   => '9888887777'
);

CALL add_user('def', 'def@def.com', 'def@def.com', 25, '9777766555');
CALL add_user('ghi', 'ghi@ghi.com', 'ghi@ghi.com', 40, '9999999999');
CALL add_user('jkl', 'jkl@jkl.com', 'jkl@jkl.com', 31, '9876543210');
CALL add_user('mno', 'mno@mno.com', 'mno@mno.com', 55, '9988776655');


-- Bookings
-- Train routes (verified from schedule table):
--   IJBC   = Indore->Jaipur->Bangalore->Chennai  | Mon/Tue/Sat -> Jun 8 Mon
--   KCBMD  = Kolkata->Chennai->Bangalore->Mumbai->Delhi | Mon/Wed/Fri -> Jun 8 Mon
--   KMD    = Kolkata->Mumbai->Delhi              | Mon/Thu     -> Jun 8 Mon
--   LGCP   = Lucknow->Gujarat->Chennai->Palakkad | Mon         -> Jun 8 Mon, Jun 15 Mon
--   GIJK   = Gujarat->Indore->Jaipur->Kolkata    | Thu         -> Jun 11 Thu, Jun 18 Thu

-- TC-1: IJBC Mon/Tue/Sat -> Jun 8 (Mon)
\c railway_reservation_system abc@abc.com

CALL book_tickets(
    in_name      => ARRAY['ghi', 'jkl', 'mno', 'pqr']::VARCHAR(100)[],
    in_age       => ARRAY[13, 15, 17, 19]::INT[],
    in_seat_type => ARRAY['NON-AC', 'NON-AC', 'NON-AC', 'NON-AC']::SEAT_TYPE[],
    src_station  => 'Indore_RS',
    dest_station => 'Bangalore_RS',
    train_name   => 'IJBC',
    in_date      => '2026-06-08'::DATE
);

-- TC-2: KCBMD Mon/Wed/Fri -> Jun 8 (Mon)
\c railway_reservation_system ghi@ghi.com
CALL book_tickets(
    ARRAY['yogita']::VARCHAR(100)[],
    ARRAY[35]::INT[],
    ARRAY['NON-AC']::SEAT_TYPE[],
    'Kolkata_RS',
    'Bangalore_RS',
    'KCBMD',
    '2026-06-08'::DATE
);
CALL book_tickets(
    ARRAY['nanu']::VARCHAR(100)[],
    ARRAY[30]::INT[],
    ARRAY['NON-AC']::SEAT_TYPE[],
    'Bangalore_RS',
    'Delhi_RS',
    'KCBMD',
    '2026-06-08'::DATE
);

\c railway_reservation_system mno@mno.com
CALL book_tickets(
    ARRAY['titu']::VARCHAR(100)[],
    ARRAY[31]::INT[],
    ARRAY['NON-AC']::SEAT_TYPE[],
    'Chennai_RS',
    'Delhi_RS',
    'KCBMD',
    '2026-06-08'::DATE
);

-- TC-3: KMD Mon/Thu -> Jun 8 (Mon) | Kolkata->Mumbai->Delhi
\c railway_reservation_system mno@mno.com
CALL book_tickets(
    ARRAY['u1', 'u2', 'u3', 'u4', 'u5']::VARCHAR(100)[],
    ARRAY[27, 29, 31, 25, 15]::INT[],
    ARRAY['AC','NON-AC','NON-AC','NON-AC','NON-AC']::SEAT_TYPE[],
    'Kolkata_RS',
    'Delhi_RS',
    'KMD',
    '2026-06-08'::DATE
);

-- TC-4: LGCP Mon -> Jun 8 (Mon) | Lucknow->Gujarat->Chennai->Palakkad
\c railway_reservation_system abc@abc.com
CALL book_tickets(
    ARRAY['zyx']::VARCHAR(100)[],
    ARRAY[13]::INT[],
    ARRAY['AC']::SEAT_TYPE[],
    'Lucknow_RS'::VARCHAR(100),
    'Chennai_RS'::VARCHAR(100),
    'LGCP'::VARCHAR(100),
    '2026-06-08'::DATE
);

\c railway_reservation_system mno@mno.com
CALL book_tickets(
    ARRAY['wvu']::VARCHAR(100)[],
    ARRAY[29]::INT[],
    ARRAY['AC']::SEAT_TYPE[],
    'Gujarat_RS'::VARCHAR(100),
    'Palakkad_RS'::VARCHAR(100),
    'LGCP'::VARCHAR(100),
    '2026-06-08'::DATE
);

\c railway_reservation_system def@def.com
CALL book_tickets(
    ARRAY['lkj', 'gfe']::VARCHAR(100)[],
    ARRAY[37, 55]::INT[],
    ARRAY['AC', 'NON-AC']::SEAT_TYPE[],
    'Gujarat_RS'::VARCHAR(100),
    'Chennai_RS'::VARCHAR(100),
    'LGCP'::VARCHAR(100),
    '2026-06-08'::DATE
);

-- TC-5: LGCP Mon -> Jun 15 (Mon)
\c railway_reservation_system abc@abc.com
CALL book_tickets(
    ARRAY['cba']::VARCHAR(100)[],
    ARRAY[13]::INT[],
    ARRAY['AC']::SEAT_TYPE[],
    'Lucknow_RS'::VARCHAR(100),
    'Gujarat_RS'::VARCHAR(100),
    'LGCP'::VARCHAR(100),
    '2026-06-15'::DATE
);

\c railway_reservation_system mno@mno.com
CALL book_tickets(
    ARRAY['rqp']::VARCHAR(100)[],
    ARRAY[29]::INT[],
    ARRAY['AC']::SEAT_TYPE[],
    'Gujarat_RS'::VARCHAR(100),
    'Palakkad_RS'::VARCHAR(100),
    'LGCP'::VARCHAR(100),
    '2026-06-15'::DATE
);

\c railway_reservation_system def@def.com
CALL book_tickets(
    ARRAY['lkjv2', 'gfev2']::VARCHAR(100)[],
    ARRAY[37, 55]::INT[],
    ARRAY['AC', 'NON-AC']::SEAT_TYPE[],
    'Lucknow_RS'::VARCHAR(100),
    'Chennai_RS'::VARCHAR(100),
    'LGCP'::VARCHAR(100),
    '2026-06-15'::DATE
);

-- TC-6: GIJK - departs Gujarat on Friday (week_days=Thursday means departs day after Thursday?)
-- Based on schedule: Gujarat departs Friday, Jaipur arrives Friday
-- So book from Gujarat on the Thursday/Friday that the train runs
\c railway_reservation_system abc@abc.com
CALL book_tickets(
    ARRAY['abc']::VARCHAR(100)[],
    ARRAY[37]::INT[],
    ARRAY['AC']::SEAT_TYPE[],
    'Gujarat_RS'::VARCHAR(100),
    'Kolkata_RS'::VARCHAR(100),
    'GIJK'::VARCHAR(100),
    '2026-06-11'::DATE
);

\c railway_reservation_system def@def.com
CALL book_tickets(
    ARRAY['def']::VARCHAR(100)[],
    ARRAY[55]::INT[],
    ARRAY['AC']::SEAT_TYPE[],
    'Gujarat_RS'::VARCHAR(100),
    'Jaipur_RS'::VARCHAR(100),
    'GIJK'::VARCHAR(100),
    '2026-06-11'::DATE
);

\c railway_reservation_system ghi@ghi.com
CALL book_tickets(
    ARRAY['ghi']::VARCHAR(100)[],
    ARRAY[61]::INT[],
    ARRAY['AC']::SEAT_TYPE[],
    'Gujarat_RS',
    'Kolkata_RS',
    'GIJK',
    '2026-06-18'::DATE
);
