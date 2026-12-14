CREATE TABLE publications (
    id uuid PRIMARY KEY,
    number integer NOT NULL UNIQUE CHECK (number >= 1),
    generated_at timestamptz NOT NULL,
    date_from date NOT NULL,
    date_to date NOT NULL,
    content_hash text NOT NULL,
    CHECK (date_from <= date_to)
);

CREATE TABLE subjects (
    publication_id uuid NOT NULL REFERENCES publications (id),
    id uuid NOT NULL,
    name text NOT NULL,
    PRIMARY KEY (publication_id, id)
);

CREATE TABLE teachers (
    publication_id uuid NOT NULL REFERENCES publications (id),
    id uuid NOT NULL,
    name text NOT NULL,
    PRIMARY KEY (publication_id, id)
);

CREATE TABLE auditoriums (
    publication_id uuid NOT NULL REFERENCES publications (id),
    id uuid NOT NULL,
    name text NOT NULL,
    PRIMARY KEY (publication_id, id)
);

CREATE TABLE study_groups (
    publication_id uuid NOT NULL REFERENCES publications (id),
    id uuid NOT NULL,
    name text NOT NULL,
    PRIMARY KEY (publication_id, id)
);

CREATE TABLE lessons (
    publication_id uuid NOT NULL,
    id uuid NOT NULL,
    date date NOT NULL,
    time_start time NOT NULL,
    time_end time NOT NULL,
    subject_id uuid NOT NULL,
    teacher_id uuid NOT NULL,
    audience_id uuid NOT NULL,
    PRIMARY KEY (publication_id, id),
    FOREIGN KEY (publication_id, subject_id) REFERENCES subjects (publication_id, id),
    FOREIGN KEY (publication_id, teacher_id) REFERENCES teachers (publication_id, id),
    FOREIGN KEY (publication_id, audience_id) REFERENCES auditoriums (publication_id, id),
    CHECK (time_start < time_end)
);

CREATE TABLE lesson_groups (
    publication_id uuid NOT NULL,
    lesson_id uuid NOT NULL,
    group_id uuid NOT NULL,
    PRIMARY KEY (publication_id, lesson_id, group_id),
    FOREIGN KEY (publication_id, lesson_id) REFERENCES lessons (publication_id, id),
    FOREIGN KEY (publication_id, group_id) REFERENCES study_groups (publication_id, id)
);
