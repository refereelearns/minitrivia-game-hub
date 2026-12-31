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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      game_director_advisory_policy: {
        Row: {
          advisory_enabled: boolean
          id: number
          max_concurrent_requests: number
          max_requests_per_minute: number
          monthly_budget_usd: number
          proposed_monthly_cap_usd: number
          schema_version: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advisory_enabled?: boolean
          id?: number
          max_concurrent_requests?: number
          max_requests_per_minute?: number
          monthly_budget_usd?: number
          proposed_monthly_cap_usd?: number
          schema_version?: number
          updated_at?: string
        }
        Update: {
          advisory_enabled?: boolean
          id?: number
          max_concurrent_requests?: number
          max_requests_per_minute?: number
          monthly_budget_usd?: number
          proposed_monthly_cap_usd?: number
          schema_version?: number
          updated_at?: string
        }
        Relationships: []
      }
      game_director_advisory_usage: {
        Row: {
          actual_usd: number | null
          administrator_id: string
          created_at: string
          id: string
          input_tokens: number | null
          model: string
          output_tokens: number | null
          period: string
          request_id: string
          reserved_usd: number
          scope: string
          settled_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          actual_usd?: number | null
          administrator_id: string
          created_at?: string
          id?: string
          input_tokens?: number | null
          model: string
          output_tokens?: number | null
          period: string
          request_id: string
          reserved_usd: number
          scope: string
          settled_at?: string | null
          status?: string
        }
        Update: {
          actual_usd?: number | null
          administrator_id?: string
          created_at?: string
          id?: string
          input_tokens?: number | null
          model?: string
          output_tokens?: number | null
          period?: string
          request_id?: string
          reserved_usd?: number
          scope?: string
          settled_at?: string | null
          status?: string
        }
        Relationships: []
      }
      game_director_audit_log: {
        Row: {
          administrator_id: string
          created_at: string
          entity_id: string | null
          game_id: string | null
          id: string
          metadata: NonNullable<Json>
          operation: string
        }
        ComputedFields: never
        Insert: {
          administrator_id: string
          created_at?: string
          entity_id?: string | null
          game_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
          operation: string
        }
        Update: {
          administrator_id?: string
          created_at?: string
          entity_id?: string | null
          game_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
          operation?: string
        }
        Relationships: []
      }
      game_director_content_days: {
        Row: {
          adapter_version: string
          day: string
          game_id: string
          payload: NonNullable<Json>
          plan_id: string
        }
        ComputedFields: never
        Insert: {
          adapter_version: string
          day: string
          game_id: string
          payload: NonNullable<Json>
          plan_id: string
        }
        Update: {
          adapter_version?: string
          day?: string
          game_id?: string
          payload?: NonNullable<Json>
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_director_content_days_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "game_director_content_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      game_director_content_fingerprints: {
        Row: {
          fingerprint: string
          game_id: string
          plan_id: string
        }
        ComputedFields: never
        Insert: {
          fingerprint: string
          game_id: string
          plan_id: string
        }
        Update: {
          fingerprint?: string
          game_id?: string
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_director_content_fingerprints_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "game_director_content_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      game_director_content_plans: {
        Row: {
          adapter_version: string
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string
          digest: string
          game_id: string
          id: string
          quality_version: string | null
          rule_version: number
          snapshot_json: string
          status: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          adapter_version: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by: string
          digest: string
          game_id: string
          id?: string
          quality_version?: string | null
          rule_version: number
          snapshot_json: string
          status?: string
          week_start: string
        }
        Update: {
          adapter_version?: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string
          digest?: string
          game_id?: string
          id?: string
          quality_version?: string | null
          rule_version?: number
          snapshot_json?: string
          status?: string
          week_start?: string
        }
        Relationships: []
      }
      game_director_credit_trial_policy: {
        Row: {
          cap_micros: number
          enabled: boolean
          id: number
        }
        ComputedFields: never
        Insert: {
          cap_micros: number
          enabled?: boolean
          id: number
        }
        Update: {
          cap_micros?: number
          enabled?: boolean
          id?: number
        }
        Relationships: []
      }
      game_director_credit_trial_usage: {
        Row: {
          actual_micros: number | null
          administrator_id: string
          created_at: string
          input_bound: number
          input_tokens: number | null
          model: string
          output_bound: number
          output_tokens: number | null
          request_id: string
          reserved_micros: number
          scope: string
          settled_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          actual_micros?: number | null
          administrator_id: string
          created_at?: string
          input_bound: number
          input_tokens?: number | null
          model?: string
          output_bound: number
          output_tokens?: number | null
          request_id: string
          reserved_micros: number
          scope: string
          settled_at?: string | null
          status?: string
        }
        Update: {
          actual_micros?: number | null
          administrator_id?: string
          created_at?: string
          input_bound?: number
          input_tokens?: number | null
          model?: string
          output_bound?: number
          output_tokens?: number | null
          request_id?: string
          reserved_micros?: number
          scope?: string
          settled_at?: string | null
          status?: string
        }
        Relationships: []
      }
      game_director_decisions: {
        Row: {
          created_at: string
          decision_key: string
          id: string
          provenance: string
          recorded_by: string
          scope: string
          statement: string
          status: string
          title: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision_key: string
          id?: string
          provenance: string
          recorded_by: string
          scope: string
          statement: string
          status: string
          title: string
          version: number
        }
        Update: {
          created_at?: string
          decision_key?: string
          id?: string
          provenance?: string
          recorded_by?: string
          scope?: string
          statement?: string
          status?: string
          title?: string
          version?: number
        }
        Relationships: []
      }
      game_director_rule_versions: {
        Row: {
          created_at: string
          created_by: string
          description: string
          game_id: string
          id: string
          rules: NonNullable<Json>
          schema_version: number
          status: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          game_id: string
          id?: string
          rules: NonNullable<Json>
          schema_version?: number
          status?: string
          updated_at?: string
          version: number
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          game_id?: string
          id?: string
          rules?: NonNullable<Json>
          schema_version?: number
          status?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      game_director_runs: {
        Row: {
          administrator_id: string
          ai_cost_usd: number
          ai_request_count: number
          completed_at: string
          id: string
          results: NonNullable<Json>
          run_type: string
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          administrator_id: string
          ai_cost_usd?: number
          ai_request_count?: number
          completed_at?: string
          id?: string
          results: NonNullable<Json>
          run_type?: string
          started_at?: string
          status?: string
        }
        Update: {
          administrator_id?: string
          ai_cost_usd?: number
          ai_request_count?: number
          completed_at?: string
          id?: string
          results?: NonNullable<Json>
          run_type?: string
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      game_director_settings: {
        Row: {
          ai_budget_limit_usd: number
          ai_generation_enabled: boolean
          automatic_publishing_enabled: boolean
          automatic_scheduling_enabled: boolean
          director_status: string
          draft_policy: NonNullable<Json>
          human_approval_required: boolean
          id: number
          schema_version: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_budget_limit_usd?: number
          ai_generation_enabled?: boolean
          automatic_publishing_enabled?: boolean
          automatic_scheduling_enabled?: boolean
          director_status?: string
          draft_policy?: NonNullable<Json>
          human_approval_required?: boolean
          id?: number
          schema_version?: number
          updated_at?: string
        }
        Update: {
          ai_budget_limit_usd?: number
          ai_generation_enabled?: boolean
          automatic_publishing_enabled?: boolean
          automatic_scheduling_enabled?: boolean
          director_status?: string
          draft_policy?: NonNullable<Json>
          human_approval_required?: boolean
          id?: number
          schema_version?: number
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      game_director_current_decisions: {
        Row: {
          created_at: string | null
          decision_key: string | null
          id: string | null
          provenance: string | null
          scope: string | null
          statement: string | null
          status: string | null
          title: string | null
          version: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      director_advisory_credit_reserve: {
        Args: {
          _actor: string
          _input_bound: number
          _output_bound: number
          _request_id: string
          _scope: string
        }
        Returns: Json
      }
      director_advisory_credit_settle: {
        Args: {
          _actor: string
          _input_tokens: number
          _output_tokens: number
          _request_id: string
        }
        Returns: undefined
      }
      director_advisory_credit_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      director_advisory_reserve: {
        Args: {
          _actor: string
          _model: string
          _request_id: string
          _reserve_usd: number
          _scope: string
        }
        Returns: Json
      }
      director_advisory_settle: {
        Args: {
          _actor: string
          _actual_usd: number
          _input_tokens: number
          _output_tokens: number
          _request_id: string
          _status: string
        }
        Returns: undefined
      }
      director_advisory_usage_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      director_content_history: { Args: { _game_id: string }; Returns: Json }
      director_content_save: {
        Args: { _actor: string; _digest: string; _snapshot: string }
        Returns: string
      }
      director_content_schedule: {
        Args: {
          _actor: string
          _confirmed: boolean
          _digest: string
          _plan_id: string
          _quality_version: string
        }
        Returns: Json
      }
      director_record_decision: {
        Args: {
          _actor: string
          _decision_key?: string
          _provenance: string
          _scope: string
          _statement: string
          _status: string
          _title: string
        }
        Returns: {
          created_at: string
          decision_key: string
          id: string
          provenance: string
          recorded_by: string
          scope: string
          statement: string
          status: string
          title: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "game_director_decisions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      director_record_export: {
        Args: { _actor: string; _entity_id?: string }
        Returns: undefined
      }
      director_record_readiness: {
        Args: { _actor: string; _results: Json }
        Returns: string
      }
      director_save_draft: {
        Args: {
          _actor: string
          _description: string
          _game_id: string
          _rules: Json
        }
        Returns: {
          created_at: string
          created_by: string
          description: string
          game_id: string
          id: string
          rules: NonNullable<Json>
          schema_version: number
          status: string
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "game_director_rule_versions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      director_save_policy: {
        Args: { _actor: string; _policy: Json }
        Returns: undefined
      }
      director_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      game_content_today: { Args: { _game_id: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
