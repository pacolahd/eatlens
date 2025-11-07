export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      ai_corrections: {
        Row: {
          confidence_score: number | null
          created_at: string
          fields_corrected: string[]
          id: string
          meal_id: string
          original_analysis: Json
          quality_issues: string[] | null
          user_corrections: Json
          user_id: string
        }
        Insert: {
          confidence_score?: number | null
          created_at?: string
          fields_corrected: string[]
          id?: string
          meal_id: string
          original_analysis: Json
          quality_issues?: string[] | null
          user_corrections: Json
          user_id: string
        }
        Update: {
          confidence_score?: number | null
          created_at?: string
          fields_corrected?: string[]
          id?: string
          meal_id?: string
          original_analysis?: Json
          quality_issues?: string[] | null
          user_corrections?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_corrections_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_corrections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expo_push_tokens: {
        Row: {
          app_version: string | null
          created_at: string
          device_name: string | null
          device_type: string
          failed_attempts: number
          id: string
          is_active: boolean
          last_used_at: string
          token: string
          user_id: string
        }
        Insert: {
          app_version?: string | null
          created_at?: string
          device_name?: string | null
          device_type: string
          failed_attempts?: number
          id?: string
          is_active?: boolean
          last_used_at?: string
          token: string
          user_id: string
        }
        Update: {
          app_version?: string | null
          created_at?: string
          device_name?: string | null
          device_type?: string
          failed_attempts?: number
          id?: string
          is_active?: boolean
          last_used_at?: string
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expo_push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meals: {
        Row: {
          ai_attempted: boolean
          ai_failed: boolean
          ai_reasoning: Json | null
          confidence: number | null
          created_at: string
          created_by: string | null
          cuisine: string | null
          deleted_at: string | null
          description: string | null
          edited_fields: string[] | null
          failure_reason: string | null
          healthiness: string | null
          id: string
          image_metadata: Json | null
          image_urls: string[]
          ingredients: string[] | null
          manually_edited: boolean
          meal_date: string
          meal_type: string
          notes: string | null
          primary_image_url: string
          quality_assessment: Json | null
          tags: string[] | null
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        Insert: {
          ai_attempted?: boolean
          ai_failed?: boolean
          ai_reasoning?: Json | null
          confidence?: number | null
          created_at?: string
          created_by?: string | null
          cuisine?: string | null
          deleted_at?: string | null
          description?: string | null
          edited_fields?: string[] | null
          failure_reason?: string | null
          healthiness?: string | null
          id?: string
          image_metadata?: Json | null
          image_urls: string[]
          ingredients?: string[] | null
          manually_edited?: boolean
          meal_date?: string
          meal_type: string
          notes?: string | null
          primary_image_url: string
          quality_assessment?: Json | null
          tags?: string[] | null
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          ai_attempted?: boolean
          ai_failed?: boolean
          ai_reasoning?: Json | null
          confidence?: number | null
          created_at?: string
          created_by?: string | null
          cuisine?: string | null
          deleted_at?: string | null
          description?: string | null
          edited_fields?: string[] | null
          failure_reason?: string | null
          healthiness?: string | null
          id?: string
          image_metadata?: Json | null
          image_urls?: string[]
          ingredients?: string[] | null
          manually_edited?: boolean
          meal_date?: string
          meal_type?: string
          notes?: string | null
          primary_image_url?: string
          quality_assessment?: Json | null
          tags?: string[] | null
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meals_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_log: {
        Row: {
          body: string | null
          channel: string
          clicked_at: string | null
          context: Json | null
          created_at: string
          dismissed_at: string | null
          error_message: string | null
          id: string
          notification_type: string
          opened_at: string | null
          sent_successfully: boolean | null
          title: string | null
          user_id: string
        }
        Insert: {
          body?: string | null
          channel: string
          clicked_at?: string | null
          context?: Json | null
          created_at?: string
          dismissed_at?: string | null
          error_message?: string | null
          id?: string
          notification_type: string
          opened_at?: string | null
          sent_successfully?: boolean | null
          title?: string | null
          user_id: string
        }
        Update: {
          body?: string | null
          channel?: string
          clicked_at?: string | null
          context?: Json | null
          created_at?: string
          dismissed_at?: string | null
          error_message?: string | null
          id?: string
          notification_type?: string
          opened_at?: string | null
          sent_successfully?: boolean | null
          title?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ai_uses_reset_date: string
          ai_uses_today: number
          created_at: string
          current_streak: number
          daily_meal_count_today: number
          deleted_at: string | null
          email: string
          goals: string[] | null
          id: string
          is_premium: boolean
          last_meal_date: string | null
          longest_streak: number
          name: string
          notification_preferences: Json | null
          onboarding_completed: boolean
          onboarding_completed_at: string | null
          subscription_id: string | null
          subscription_status: string | null
          timezone: string
          total_meals_logged: number
          trial_start_date: string
          updated_at: string
        }
        Insert: {
          ai_uses_reset_date?: string
          ai_uses_today?: number
          created_at?: string
          current_streak?: number
          daily_meal_count_today?: number
          deleted_at?: string | null
          email: string
          goals?: string[] | null
          id: string
          is_premium?: boolean
          last_meal_date?: string | null
          longest_streak?: number
          name: string
          notification_preferences?: Json | null
          onboarding_completed?: boolean
          onboarding_completed_at?: string | null
          subscription_id?: string | null
          subscription_status?: string | null
          timezone?: string
          total_meals_logged?: number
          trial_start_date?: string
          updated_at?: string
        }
        Update: {
          ai_uses_reset_date?: string
          ai_uses_today?: number
          created_at?: string
          current_streak?: number
          daily_meal_count_today?: number
          deleted_at?: string | null
          email?: string
          goals?: string[] | null
          id?: string
          is_premium?: boolean
          last_meal_date?: string | null
          longest_streak?: number
          name?: string
          notification_preferences?: Json | null
          onboarding_completed?: boolean
          onboarding_completed_at?: string | null
          subscription_id?: string | null
          subscription_status?: string | null
          timezone?: string
          total_meals_logged?: number
          trial_start_date?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_trial_days_remaining: {
        Args: { user_uuid: string }
        Returns: number
      }
      can_user_use_ai: { Args: { user_uuid: string }; Returns: boolean }
      delete_user_data: { Args: { user_uuid: string }; Returns: undefined }
      export_user_data: { Args: { user_uuid: string }; Returns: Json }
      reset_daily_counters: { Args: never; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
