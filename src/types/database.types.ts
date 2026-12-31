export type Json =
  string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1";
  };
  public: {
    Tables: {
      app_admins: {
        Row: { created_at: string; user_id: string };
        Insert: { created_at?: string; user_id: string };
        Update: { created_at?: string; user_id?: string };
        Relationships: [];
      };
      community_posts: {
        Row: {
          author_alias: string;
          author_id: string | null;
          body: string;
          created_at: string;
          id: string;
          is_sample: boolean;
          published_at: string | null;
          reject_reason: string | null;
          section: Database["public"]["Enums"]["community_section"];
          status: Database["public"]["Enums"]["moderation_status"];
          title: string;
          updated_at: string;
        };
        Insert: {
          author_alias?: string;
          author_id?: string | null;
          body: string;
          created_at?: string;
          id?: string;
          is_sample?: boolean;
          published_at?: string | null;
          reject_reason?: string | null;
          section: Database["public"]["Enums"]["community_section"];
          status?: Database["public"]["Enums"]["moderation_status"];
          title: string;
          updated_at?: string;
        };
        Update: {
          author_alias?: string;
          author_id?: string | null;
          body?: string;
          created_at?: string;
          id?: string;
          is_sample?: boolean;
          published_at?: string | null;
          reject_reason?: string | null;
          section?: Database["public"]["Enums"]["community_section"];
          status?: Database["public"]["Enums"]["moderation_status"];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "community_posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      community_replies: {
        Row: {
          author_alias: string;
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          post_id: string;
          reject_reason: string | null;
          status: Database["public"]["Enums"]["moderation_status"];
        };
        Insert: {
          author_alias?: string;
          author_id?: string;
          body: string;
          created_at?: string;
          id?: string;
          post_id: string;
          reject_reason?: string | null;
          status?: Database["public"]["Enums"]["moderation_status"];
        };
        Update: {
          author_alias?: string;
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          post_id?: string;
          reject_reason?: string | null;
          status?: Database["public"]["Enums"]["moderation_status"];
        };
        Relationships: [
          {
            foreignKeyName: "community_replies_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "community_replies_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "community_posts";
            referencedColumns: ["id"];
          },
        ];
      };
      community_reports: {
        Row: {
          created_at: string;
          id: string;
          note: string | null;
          post_id: string | null;
          reason: Database["public"]["Enums"]["report_reason"];
          reply_id: string | null;
          reporter_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          note?: string | null;
          post_id?: string | null;
          reason: Database["public"]["Enums"]["report_reason"];
          reply_id?: string | null;
          reporter_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          note?: string | null;
          post_id?: string | null;
          reason?: Database["public"]["Enums"]["report_reason"];
          reply_id?: string | null;
          reporter_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "community_reports_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "community_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "community_reports_reply_id_fkey";
            columns: ["reply_id"];
            isOneToOne: false;
            referencedRelation: "community_replies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "community_reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      health_professional_verifications: {
        Row: {
          profession: string;
          user_id: string;
          verified_at: string;
          verified_by: string | null;
        };
        Insert: {
          profession: string;
          user_id: string;
          verified_at?: string;
          verified_by?: string | null;
        };
        Update: {
          profession?: string;
          user_id?: string;
          verified_at?: string;
          verified_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "health_professional_verifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      invite_codes: {
        Row: {
          code: string;
          expires_at: string;
          patient_id: string;
          used_at: string | null;
          used_by: string | null;
        };
        Insert: {
          code: string;
          expires_at: string;
          patient_id: string;
          used_at?: string | null;
          used_by?: string | null;
        };
        Update: {
          code?: string;
          expires_at?: string;
          patient_id?: string;
          used_at?: string | null;
          used_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "invite_codes_patient_id_fkey";
            columns: ["patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invite_codes_used_by_fkey";
            columns: ["used_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      level_history: {
        Row: {
          changed_by: string | null;
          created_at: string;
          from_level: string;
          id: string;
          patient_id: string;
          reason: string;
          to_level: string;
        };
        Insert: {
          changed_by?: string | null;
          created_at?: string;
          from_level: string;
          id?: string;
          patient_id: string;
          reason: string;
          to_level: string;
        };
        Update: {
          changed_by?: string | null;
          created_at?: string;
          from_level?: string;
          id?: string;
          patient_id?: string;
          reason?: string;
          to_level?: string;
        };
        Relationships: [
          {
            foreignKeyName: "level_history_changed_by_fkey";
            columns: ["changed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "level_history_patient_id_fkey";
            columns: ["patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["id"];
          },
        ];
      };
      patients: {
        Row: {
          aphasia_type: string;
          alias: string;
          birth_year: number | null;
          caregiver_name: string | null;
          created_at: string;
          current_level: string;
          favorite_artists: string[];
          favorite_genres: string[];
          id: string;
          owner_id: string;
          tap_hand: string;
          training_mode: string;
          updated_at: string;
        };
        Insert: {
          aphasia_type?: string;
          alias: string;
          birth_year?: number | null;
          caregiver_name?: string | null;
          created_at?: string;
          current_level?: string;
          favorite_artists?: string[];
          favorite_genres?: string[];
          id?: string;
          owner_id: string;
          tap_hand?: string;
          training_mode?: string;
          updated_at?: string;
        };
        Update: {
          aphasia_type?: string;
          alias?: string;
          birth_year?: number | null;
          caregiver_name?: string | null;
          created_at?: string;
          current_level?: string;
          favorite_artists?: string[];
          favorite_genres?: string[];
          id?: string;
          owner_id?: string;
          tap_hand?: string;
          training_mode?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "patients_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      phrase_attempts: {
        Row: {
          clarity_score: number | null;
          created_at: string;
          id: string;
          intonation_score: number | null;
          patient_id: string;
          phrase_id: string;
          recording_path: string | null;
          reviewed_at: string | null;
          rhythm_score: number;
          session_id: string;
          step: number;
          support: string;
          therapist_clarity_score: number | null;
          therapist_note: string | null;
        };
        Insert: {
          clarity_score?: number | null;
          created_at?: string;
          id?: string;
          intonation_score?: number | null;
          patient_id: string;
          phrase_id: string;
          recording_path?: string | null;
          reviewed_at?: string | null;
          rhythm_score: number;
          session_id: string;
          step: number;
          support: string;
          therapist_clarity_score?: number | null;
          therapist_note?: string | null;
        };
        Update: {
          clarity_score?: number | null;
          created_at?: string;
          id?: string;
          intonation_score?: number | null;
          patient_id?: string;
          phrase_id?: string;
          recording_path?: string | null;
          reviewed_at?: string | null;
          rhythm_score?: number;
          session_id?: string;
          step?: number;
          support?: string;
          therapist_clarity_score?: number | null;
          therapist_note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "phrase_attempts_session_fkey";
            columns: ["session_id", "patient_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id", "patient_id"];
          },
        ];
      };
      phrase_board_items: {
        Row: {
          best_attempt_id: string | null;
          patient_id: string;
          phrase_id: string;
          pinned: boolean;
          sort_order: number;
        };
        Insert: {
          best_attempt_id?: string | null;
          patient_id: string;
          phrase_id: string;
          pinned?: boolean;
          sort_order?: number;
        };
        Update: {
          best_attempt_id?: string | null;
          patient_id?: string;
          phrase_id?: string;
          pinned?: boolean;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "phrase_board_items_best_attempt_fkey";
            columns: ["best_attempt_id", "patient_id"];
            isOneToOne: false;
            referencedRelation: "phrase_attempts";
            referencedColumns: ["id", "patient_id"];
          },
          {
            foreignKeyName: "phrase_board_items_patient_id_fkey";
            columns: ["patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
          locale: string;
          role: string;
        };
        Insert: {
          created_at?: string;
          display_name?: string;
          id: string;
          locale?: string;
          role?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
          locale?: string;
          role?: string;
        };
        Relationships: [];
      };
      sessions: {
        Row: {
          created_at: string;
          ended_at: string | null;
          id: string;
          latency_ms: number | null;
          level: string;
          mode: string;
          mood: string | null;
          patient_id: string;
          phrase_id: string | null;
          score_pct: number | null;
          song_id: string | null;
          started_at: string;
        };
        Insert: {
          created_at?: string;
          ended_at?: string | null;
          id?: string;
          latency_ms?: number | null;
          level: string;
          mode: string;
          mood?: string | null;
          patient_id: string;
          phrase_id?: string | null;
          score_pct?: number | null;
          song_id?: string | null;
          started_at?: string;
        };
        Update: {
          created_at?: string;
          ended_at?: string | null;
          id?: string;
          latency_ms?: number | null;
          level?: string;
          mode?: string;
          mood?: string | null;
          patient_id?: string;
          phrase_id?: string | null;
          score_pct?: number | null;
          song_id?: string | null;
          started_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sessions_patient_id_fkey";
            columns: ["patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["id"];
          },
        ];
      };
      therapist_links: {
        Row: {
          created_at: string;
          patient_id: string;
          therapist_id: string;
        };
        Insert: {
          created_at?: string;
          patient_id: string;
          therapist_id: string;
        };
        Update: {
          created_at?: string;
          patient_id?: string;
          therapist_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "therapist_links_patient_id_fkey";
            columns: ["patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "therapist_links_therapist_id_fkey";
            columns: ["therapist_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      community_feed: {
        Row: {
          author_alias: string | null;
          body: string | null;
          created_at: string | null;
          id: string | null;
          is_sample: boolean | null;
          is_verified_professional: boolean | null;
          published_at: string | null;
          reply_count: number | null;
          section: Database["public"]["Enums"]["community_section"] | null;
          title: string | null;
        };
        Relationships: [];
      };
      community_reply_feed: {
        Row: {
          author_alias: string | null;
          body: string | null;
          created_at: string | null;
          id: string | null;
          is_verified_professional: boolean | null;
          post_id: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "community_replies_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "community_posts";
            referencedColumns: ["id"];
          },
        ];
      };
      v_patient_weekly_summary: {
        Row: {
          avg_score_pct: number | null;
          iso_week: number | null;
          iso_year: number | null;
          patient_id: string | null;
          sessions: number | null;
          total_minutes: number | null;
          week_start: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sessions_patient_id_fkey";
            columns: ["patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      community_alias: {
        Args: { uid: string };
        Returns: string;
      };
      is_app_admin: {
        Args: never;
        Returns: boolean;
      };
      moderate_post: {
        Args: { action: string; post_id: string; reason?: string };
        Returns: undefined;
      };
      moderate_reply: {
        Args: { action: string; reason?: string; reply_id: string };
        Returns: undefined;
      };
      create_invite_code: {
        Args: { pid: string };
        Returns: string;
      };
      handle_new_user: {
        Args: never;
        Returns: unknown;
      };
      is_linked_therapist: {
        Args: { pid: string };
        Returns: boolean;
      };
      is_patient_owner: {
        Args: { pid: string };
        Returns: boolean;
      };
      is_therapist_of_profile: {
        Args: { profile_id: string };
        Returns: boolean;
      };
      redeem_invite_code: {
        Args: { code: string };
        Returns: string;
      };
      review_attempt: {
        Args: { attempt_id: string; clarity: number; note?: string };
        Returns: undefined;
      };
      set_patient_plan: {
        Args: { level: string; mode: string; pid: string };
        Returns: undefined;
      };
      set_updated_at: {
        Args: never;
        Returns: unknown;
      };
    };
    Enums: {
      community_section: "cerita" | "ilmu";
      moderation_status: "pending" | "published" | "rejected" | "hidden";
      report_reason:
        "spam" | "kasar" | "info_medis_menyesatkan" | "data_pribadi" | "lainnya";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DefaultSchema = Database[Extract<keyof Database, "public">];

export type Tables<
  TableName extends keyof DefaultSchema["Tables"] | keyof DefaultSchema["Views"],
> = TableName extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][TableName]["Row"]
  : TableName extends keyof DefaultSchema["Views"]
    ? DefaultSchema["Views"][TableName]["Row"]
    : never;

export type TablesInsert<TableName extends keyof DefaultSchema["Tables"]> =
  DefaultSchema["Tables"][TableName]["Insert"];

export type TablesUpdate<TableName extends keyof DefaultSchema["Tables"]> =
  DefaultSchema["Tables"][TableName]["Update"];

export type Enums<EnumName extends keyof DefaultSchema["Enums"]> =
  DefaultSchema["Enums"][EnumName];

export type CompositeTypes<TypeName extends keyof DefaultSchema["CompositeTypes"]> =
  DefaultSchema["CompositeTypes"][TypeName];

export const Constants = {
  public: {
    Enums: {
      community_section: ["cerita", "ilmu"],
      moderation_status: ["pending", "published", "rejected", "hidden"],
      report_reason: [
        "spam",
        "kasar",
        "info_medis_menyesatkan",
        "data_pribadi",
        "lainnya",
      ],
    },
  },
} as const;
