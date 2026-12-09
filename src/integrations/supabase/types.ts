export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      clips: {
        Row: {
          aspect_ratio: string
          created_at: string
          duration_seconds: number
          end_seconds: number
          id: string
          job_id: string
          start_seconds: number
          storage_key: string
          title: string
        }
        ComputedFields: never
        Insert: {
          aspect_ratio?: string
          created_at?: string
          duration_seconds: number
          end_seconds: number
          id?: string
          job_id: string
          start_seconds: number
          storage_key: string
          title: string
        }
        Update: {
          aspect_ratio?: string
          created_at?: string
          duration_seconds?: number
          end_seconds?: number
          id?: string
          job_id?: string
          start_seconds?: number
          storage_key?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "clips_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      download_events: {
        Row: {
          clip_id: string
          created_at: string
          download_type: Database["public"]["Enums"]["clipforge_download_type"]
          id: string
          job_id: string
        }
        ComputedFields: never
        Insert: {
          clip_id: string
          created_at?: string
          download_type: Database["public"]["Enums"]["clipforge_download_type"]
          id?: string
          job_id: string
        }
        Update: {
          clip_id?: string
          created_at?: string
          download_type?: Database["public"]["Enums"]["clipforge_download_type"]
          id?: string
          job_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "download_events_clip_id_job_id_fkey"
            columns: ["clip_id", "job_id"]
            isOneToOne: false
            referencedRelation: "clips"
            referencedColumns: ["id", "job_id"]
          },
          {
            foreignKeyName: "download_events_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      job_rate_limit_events: {
        Row: {
          created_at: string
          id: string
          key_hash: string
          key_kind: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key_hash: string
          key_kind: string
        }
        Update: {
          created_at?: string
          id?: string
          key_hash?: string
          key_kind?: string
        }
        Relationships: []
      }
      jobs: {
        Row: {
          created_at: string
          duration_seconds: number | null
          error_message: string | null
          expires_at: string
          id: string
          session_token_hash: string
          source_reference: string
          source_type: Database["public"]["Enums"]["clipforge_source_type"]
          status: Database["public"]["Enums"]["clipforge_job_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_seconds?: number | null
          error_message?: string | null
          expires_at: string
          id?: string
          session_token_hash: string
          source_reference: string
          source_type: Database["public"]["Enums"]["clipforge_source_type"]
          status?: Database["public"]["Enums"]["clipforge_job_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number | null
          error_message?: string | null
          expires_at?: string
          id?: string
          session_token_hash?: string
          source_reference?: string
          source_type?: Database["public"]["Enums"]["clipforge_source_type"]
          status?: Database["public"]["Enums"]["clipforge_job_status"]
          updated_at?: string
        }
        Relationships: []
      }
      rewarded_ad_events: {
        Row: {
          created_at: string
          id: string
          job_id: string
          provider: string
          provider_transaction_id: string
          verification_status: Database["public"]["Enums"]["clipforge_verification_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          job_id: string
          provider: string
          provider_transaction_id: string
          verification_status?: Database["public"]["Enums"]["clipforge_verification_status"]
        }
        Update: {
          created_at?: string
          id?: string
          job_id?: string
          provider?: string
          provider_transaction_id?: string
          verification_status?: Database["public"]["Enums"]["clipforge_verification_status"]
        }
        Relationships: [
          {
            foreignKeyName: "rewarded_ad_events_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_job_rate_limit: {
        Args: {
          p_ip_hash: string
          p_limit: number
          p_session_hash: string
          p_window_seconds: number
        }
        Returns: {
          allowed: boolean
          limited_by: string
          retry_after_seconds: number
        }[]
      }
    }
    Enums: {
      clipforge_download_type: "free" | "rewarded"
      clipforge_job_status: "queued" | "processing" | "completed" | "failed"
      clipforge_source_type: "upload" | "url"
      clipforge_verification_status: "pending" | "verified" | "rejected"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      clipforge_download_type: ["free", "rewarded"],
      clipforge_job_status: ["queued", "processing", "completed", "failed"],
      clipforge_source_type: ["upload", "url"],
      clipforge_verification_status: ["pending", "verified", "rejected"],
    },
  },
} as const
