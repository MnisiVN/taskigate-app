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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_audit: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          diff_json: Json | null
          entity_id: string
          entity_type: string
          id: string
        }
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          diff_json?: Json | null
          entity_id: string
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          diff_json?: Json | null
          entity_id?: string
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      amendments: {
        Row: {
          attachments: Json | null
          created_at: string
          deadline: string | null
          escalated_at: string | null
          escalated_reason: string | null
          id: string
          issue_type: string | null
          marketplace_decided_at: string | null
          marketplace_decided_by: string | null
          marketplace_decision: string | null
          parent_amendment_id: string | null
          proposed_changes: string | null
          proposed_days_to_deliver: number | null
          proposed_days_to_inspect: number | null
          proposed_refund: number | null
          reason_category: string
          reason_details: string
          requester_id: string
          responded_at: string | null
          revision_count: number | null
          status: string
          task_id: string
          tasker_response: string | null
          tradesafe_amendment_id: string | null
          updated_at: string
        }
        Insert: {
          attachments?: Json | null
          created_at?: string
          deadline?: string | null
          escalated_at?: string | null
          escalated_reason?: string | null
          id?: string
          issue_type?: string | null
          marketplace_decided_at?: string | null
          marketplace_decided_by?: string | null
          marketplace_decision?: string | null
          parent_amendment_id?: string | null
          proposed_changes?: string | null
          proposed_days_to_deliver?: number | null
          proposed_days_to_inspect?: number | null
          proposed_refund?: number | null
          reason_category: string
          reason_details: string
          requester_id: string
          responded_at?: string | null
          revision_count?: number | null
          status?: string
          task_id: string
          tasker_response?: string | null
          tradesafe_amendment_id?: string | null
          updated_at?: string
        }
        Update: {
          attachments?: Json | null
          created_at?: string
          deadline?: string | null
          escalated_at?: string | null
          escalated_reason?: string | null
          id?: string
          issue_type?: string | null
          marketplace_decided_at?: string | null
          marketplace_decided_by?: string | null
          marketplace_decision?: string | null
          parent_amendment_id?: string | null
          proposed_changes?: string | null
          proposed_days_to_deliver?: number | null
          proposed_days_to_inspect?: number | null
          proposed_refund?: number | null
          reason_category?: string
          reason_details?: string
          requester_id?: string
          responded_at?: string | null
          revision_count?: number | null
          status?: string
          task_id?: string
          tasker_response?: string | null
          tradesafe_amendment_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "amendments_parent_amendment_id_fkey"
            columns: ["parent_amendment_id"]
            isOneToOne: false
            referencedRelation: "amendments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "amendments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      bids: {
        Row: {
          amount: number
          attachments: string[] | null
          created_at: string
          eta_days: number
          id: string
          message: string | null
          status: Database["public"]["Enums"]["bid_status"]
          task_id: string
          tasker_id: string
          updated_at: string
        }
        Insert: {
          amount: number
          attachments?: string[] | null
          created_at?: string
          eta_days: number
          id?: string
          message?: string | null
          status?: Database["public"]["Enums"]["bid_status"]
          task_id: string
          tasker_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          attachments?: string[] | null
          created_at?: string
          eta_days?: number
          id?: string
          message?: string | null
          status?: Database["public"]["Enums"]["bid_status"]
          task_id?: string
          tasker_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bids_task_id_tasks_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bids_tasker_id_profiles_fkey"
            columns: ["tasker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      disputes: {
        Row: {
          context_id: string
          context_type: string
          created_at: string
          evidence_urls: string[] | null
          id: string
          opener_id: string
          reason: string
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["dispute_status"]
          updated_at: string
        }
        Insert: {
          context_id: string
          context_type: string
          created_at?: string
          evidence_urls?: string[] | null
          id?: string
          opener_id: string
          reason: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
          updated_at?: string
        }
        Update: {
          context_id?: string
          context_type?: string
          created_at?: string
          evidence_urls?: string[] | null
          id?: string
          opener_id?: string
          reason?: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
          updated_at?: string
        }
        Relationships: []
      }
      escrows: {
        Row: {
          amount: number
          created_at: string
          id: string
          payee_id: string
          payer_id: string
          platform_fee_percent: number | null
          provider_ref: string | null
          ref_id: string
          ref_type: string
          status: Database["public"]["Enums"]["escrow_status"]
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          payee_id: string
          payer_id: string
          platform_fee_percent?: number | null
          provider_ref?: string | null
          ref_id: string
          ref_type: string
          status?: Database["public"]["Enums"]["escrow_status"]
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          payee_id?: string
          payer_id?: string
          platform_fee_percent?: number | null
          provider_ref?: string | null
          ref_id?: string
          ref_type?: string
          status?: Database["public"]["Enums"]["escrow_status"]
          updated_at?: string
        }
        Relationships: []
      }
      favorite_taskers: {
        Row: {
          created_at: string
          id: string
          tasker_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          tasker_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          tasker_id?: string
          user_id?: string
        }
        Relationships: []
      }
      favorite_tasks: {
        Row: {
          created_at: string
          id: string
          task_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          task_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_tasks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      job_runs: {
        Row: {
          completed_at: string | null
          created_at: string
          error_details: string | null
          errors_count: number | null
          id: string
          items_processed: number | null
          job_name: string
          result_summary: Json | null
          started_at: string
          status: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          error_details?: string | null
          errors_count?: number | null
          id?: string
          items_processed?: number | null
          job_name: string
          result_summary?: Json | null
          started_at?: string
          status?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error_details?: string | null
          errors_count?: number | null
          id?: string
          items_processed?: number | null
          job_name?: string
          result_summary?: Json | null
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      kyc_documents: {
        Row: {
          created_at: string | null
          document_type: string
          file_name: string
          file_path: string
          id: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          revision_notes: string | null
          revision_requested_at: string | null
          status: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          document_type: string
          file_name: string
          file_path: string
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          revision_notes?: string | null
          revision_requested_at?: string | null
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          document_type?: string
          file_name?: string
          file_path?: string
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          revision_notes?: string | null
          revision_requested_at?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      message_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          attachments: string[] | null
          body: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
          thread_id: string
          thread_type: string
        }
        Insert: {
          attachments?: string[] | null
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
          thread_id: string
          thread_type: string
        }
        Update: {
          attachments?: string[] | null
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
          thread_id?: string
          thread_type?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          bid_id: string | null
          created_at: string
          id: string
          message: string
          metadata: Json | null
          read: boolean | null
          task_id: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Insert: {
          bid_id?: string | null
          created_at?: string
          id?: string
          message: string
          metadata?: Json | null
          read?: boolean | null
          task_id?: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          bid_id?: string | null
          created_at?: string
          id?: string
          message?: string
          metadata?: Json | null
          read?: boolean | null
          task_id?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_bid_id_fkey"
            columns: ["bid_id"]
            isOneToOne: false
            referencedRelation: "bids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      package_requests: {
        Row: {
          client_id: string
          created_at: string
          id: string
          message: string | null
          package_id: string
          status: Database["public"]["Enums"]["package_request_status"]
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          message?: string | null
          package_id: string
          status?: Database["public"]["Enums"]["package_request_status"]
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          message?: string | null
          package_id?: string
          status?: Database["public"]["Enums"]["package_request_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_requests_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          addons_json: Json | null
          created_at: string
          delivery_time_days: number
          description: string
          id: string
          is_active: boolean | null
          name: string
          price: number
          revisions: number | null
          tasker_id: string
          updated_at: string
        }
        Insert: {
          addons_json?: Json | null
          created_at?: string
          delivery_time_days: number
          description: string
          id?: string
          is_active?: boolean | null
          name: string
          price: number
          revisions?: number | null
          tasker_id: string
          updated_at?: string
        }
        Update: {
          addons_json?: Json | null
          created_at?: string
          delivery_time_days?: number
          description?: string
          id?: string
          is_active?: boolean | null
          name?: string
          price?: number
          revisions?: number | null
          tasker_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "packages_tasker_id_profiles_fkey"
            columns: ["tasker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          created_at: string
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value_json: Json
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value_json: Json
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value_json?: Json
        }
        Relationships: []
      }
      profiles: {
        Row: {
          abn: string | null
          avatar_url: string | null
          bio: string | null
          created_at: string
          first_name: string | null
          id: string
          id_number: string | null
          kyc_reference: string | null
          kyc_status: Database["public"]["Enums"]["kyc_status"] | null
          last_name: string | null
          location: string | null
          phone: string | null
          rating: number | null
          role: Database["public"]["Enums"]["app_role"]
          suspended_until: string | null
          total_reviews: number | null
          tradesafe_token_id: string | null
          updated_at: string
          user_id: string
          user_type: string | null
        }
        Insert: {
          abn?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          first_name?: string | null
          id?: string
          id_number?: string | null
          kyc_reference?: string | null
          kyc_status?: Database["public"]["Enums"]["kyc_status"] | null
          last_name?: string | null
          location?: string | null
          phone?: string | null
          rating?: number | null
          role?: Database["public"]["Enums"]["app_role"]
          suspended_until?: string | null
          total_reviews?: number | null
          tradesafe_token_id?: string | null
          updated_at?: string
          user_id: string
          user_type?: string | null
        }
        Update: {
          abn?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          first_name?: string | null
          id?: string
          id_number?: string | null
          kyc_reference?: string | null
          kyc_status?: Database["public"]["Enums"]["kyc_status"] | null
          last_name?: string | null
          location?: string | null
          phone?: string | null
          rating?: number | null
          role?: Database["public"]["Enums"]["app_role"]
          suspended_until?: string | null
          total_reviews?: number | null
          tradesafe_token_id?: string | null
          updated_at?: string
          user_id?: string
          user_type?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string | null
          endpoint: string
          id: string
          p256dh: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string | null
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string | null
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      reconciliation_runs: {
        Row: {
          completed_at: string | null
          created_at: string
          discrepancies: Json
          discrepancies_count: number
          errors: Json
          errors_count: number
          filters: Json | null
          id: string
          reconciled: number
          result_summary: Json | null
          source: string
          started_at: string
          status: string
          triggered_by: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          discrepancies?: Json
          discrepancies_count?: number
          errors?: Json
          errors_count?: number
          filters?: Json | null
          id?: string
          reconciled?: number
          result_summary?: Json | null
          source?: string
          started_at?: string
          status?: string
          triggered_by?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          discrepancies?: Json
          discrepancies_count?: number
          errors?: Json
          errors_count?: number
          filters?: Json | null
          id?: string
          reconciled?: number
          result_summary?: Json | null
          source?: string
          started_at?: string
          status?: string
          triggered_by?: string | null
        }
        Relationships: []
      }
      referrals: {
        Row: {
          converted_at: string | null
          created_at: string
          id: string
          referral_code: string
          referred_id: string | null
          referrer_id: string
          reward_amount: number | null
          reward_claimed: boolean | null
          status: string
        }
        Insert: {
          converted_at?: string | null
          created_at?: string
          id?: string
          referral_code: string
          referred_id?: string | null
          referrer_id: string
          reward_amount?: number | null
          reward_claimed?: boolean | null
          status?: string
        }
        Update: {
          converted_at?: string | null
          created_at?: string
          id?: string
          referral_code?: string
          referred_id?: string | null
          referrer_id?: string
          reward_amount?: number | null
          reward_claimed?: boolean | null
          status?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          context_id: string
          context_type: string
          created_at: string
          id: string
          ratee_id: string
          rater_id: string
          rating: number
        }
        Insert: {
          comment?: string | null
          context_id: string
          context_type: string
          created_at?: string
          id?: string
          ratee_id: string
          rater_id: string
          rating: number
        }
        Update: {
          comment?: string | null
          context_id?: string
          context_type?: string
          created_at?: string
          id?: string
          ratee_id?: string
          rater_id?: string
          rating?: number
        }
        Relationships: []
      }
      service_categories: {
        Row: {
          created_at: string
          icon: string
          id: number
          image_url: string | null
          is_active: boolean | null
          name: string
          slug: string
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          icon: string
          id: number
          image_url?: string | null
          is_active?: boolean | null
          name: string
          slug: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          icon?: string
          id?: number
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          slug?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      service_price_hints: {
        Row: {
          basis: string
          callout_max: number | null
          callout_min: number | null
          created_at: string
          currency: string
          fixed_max: number | null
          fixed_min: number | null
          hourly_max: number | null
          hourly_min: number | null
          id: string
          labour_only: boolean | null
          notes: string | null
          per_unit_max: number | null
          per_unit_min: number | null
          subcategory_slug: string
          unit_type: string | null
          updated_at: string
        }
        Insert: {
          basis: string
          callout_max?: number | null
          callout_min?: number | null
          created_at?: string
          currency?: string
          fixed_max?: number | null
          fixed_min?: number | null
          hourly_max?: number | null
          hourly_min?: number | null
          id?: string
          labour_only?: boolean | null
          notes?: string | null
          per_unit_max?: number | null
          per_unit_min?: number | null
          subcategory_slug: string
          unit_type?: string | null
          updated_at?: string
        }
        Update: {
          basis?: string
          callout_max?: number | null
          callout_min?: number | null
          created_at?: string
          currency?: string
          fixed_max?: number | null
          fixed_min?: number | null
          hourly_max?: number | null
          hourly_min?: number | null
          id?: string
          labour_only?: boolean | null
          notes?: string | null
          per_unit_max?: number | null
          per_unit_min?: number | null
          subcategory_slug?: string
          unit_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_price_hints_subcategory_slug_fkey"
            columns: ["subcategory_slug"]
            isOneToOne: true
            referencedRelation: "service_subcategories"
            referencedColumns: ["slug"]
          },
        ]
      }
      service_subcategories: {
        Row: {
          category_id: number
          created_at: string
          description: string | null
          id: number
          image_url: string | null
          is_active: boolean | null
          name: string
          regulated: boolean | null
          ruleset_ref: string | null
          scoping_questions: string[] | null
          search_tags: string[] | null
          slug: string
          updated_at: string
        }
        Insert: {
          category_id: number
          created_at?: string
          description?: string | null
          id: number
          image_url?: string | null
          is_active?: boolean | null
          name: string
          regulated?: boolean | null
          ruleset_ref?: string | null
          scoping_questions?: string[] | null
          search_tags?: string[] | null
          slug: string
          updated_at?: string
        }
        Update: {
          category_id?: number
          created_at?: string
          description?: string | null
          id?: number
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          regulated?: boolean | null
          ruleset_ref?: string | null
          scoping_questions?: string[] | null
          search_tags?: string[] | null
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_subcategories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      strikes: {
        Row: {
          created_at: string
          dispute_id: string | null
          expires_at: string | null
          id: string
          issued_at: string
          issued_by: string | null
          notes: string | null
          reason: string
          revoke_reason: string | null
          revoked_at: string | null
          revoked_by: string | null
          severity: string
          task_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          dispute_id?: string | null
          expires_at?: string | null
          id?: string
          issued_at?: string
          issued_by?: string | null
          notes?: string | null
          reason: string
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          severity?: string
          task_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          dispute_id?: string | null
          expires_at?: string | null
          id?: string
          issued_at?: string
          issued_by?: string | null
          notes?: string | null
          reason?: string
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          severity?: string
          task_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "strikes_dispute_id_fkey"
            columns: ["dispute_id"]
            isOneToOne: false
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "strikes_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_cycles: {
        Row: {
          amount: number
          completed_at: string | null
          created_at: string
          cycle_index: number
          id: string
          started_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          subscription_id: string
          updated_at: string
        }
        Insert: {
          amount: number
          completed_at?: string | null
          created_at?: string
          cycle_index: number
          id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          subscription_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          completed_at?: string | null
          created_at?: string
          cycle_index?: number
          id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          subscription_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_cycles_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          created_at: string
          description: string
          discount_tiers_json: Json | null
          frequency: Database["public"]["Enums"]["subscription_frequency"]
          id: string
          is_active: boolean | null
          name: string
          price_per_cycle: number
          tasker_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description: string
          discount_tiers_json?: Json | null
          frequency: Database["public"]["Enums"]["subscription_frequency"]
          id?: string
          is_active?: boolean | null
          name: string
          price_per_cycle: number
          tasker_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          discount_tiers_json?: Json | null
          frequency?: Database["public"]["Enums"]["subscription_frequency"]
          id?: string
          is_active?: boolean | null
          name?: string
          price_per_cycle?: number
          tasker_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_plans_tasker_id_profiles_fkey"
            columns: ["tasker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          auto_renew: boolean | null
          client_id: string
          created_at: string
          discount_percent: number | null
          id: string
          next_run_at: string | null
          plan_id: string
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
        }
        Insert: {
          auto_renew?: boolean | null
          client_id: string
          created_at?: string
          discount_percent?: number | null
          id?: string
          next_run_at?: string | null
          plan_id: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Update: {
          auto_renew?: boolean | null
          client_id?: string
          created_at?: string
          discount_percent?: number | null
          id?: string
          next_run_at?: string | null
          plan_id?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      task_status_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          status: string
          task_id: string
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          status: string
          task_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          status?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_status_history_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_templates: {
        Row: {
          created_at: string
          description: string
          icon_name: string
          id: string
          is_active: boolean
          max_budget: number
          min_budget: number
          slug: string
          sort_order: number
          subcategory_slug: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description: string
          icon_name: string
          id?: string
          is_active?: boolean
          max_budget: number
          min_budget: number
          slug: string
          sort_order?: number
          subcategory_slug: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          icon_name?: string
          id?: string
          is_active?: boolean
          max_budget?: number
          min_budget?: number
          slug?: string
          sort_order?: number
          subcategory_slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_templates_subcategory_slug_fkey"
            columns: ["subcategory_slug"]
            isOneToOne: false
            referencedRelation: "service_subcategories"
            referencedColumns: ["slug"]
          },
        ]
      }
      tasker_availability: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          is_available: boolean
          start_time: string
          tasker_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          is_available?: boolean
          start_time: string
          tasker_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          is_available?: boolean
          start_time?: string
          tasker_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasker_availability_tasker_id_fkey"
            columns: ["tasker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tasker_portfolio: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string
          tasker_id: string
          title: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url: string
          tasker_id: string
          title?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string
          tasker_id?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasker_portfolio_tasker_id_fkey"
            columns: ["tasker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tasker_service_areas: {
        Row: {
          created_at: string
          currency: string
          description: string | null
          id: string
          is_active: boolean
          location: string
          pricing_type: string
          rate: number
          subcategory_id: number
          tasker_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean
          location: string
          pricing_type: string
          rate: number
          subcategory_id: number
          tasker_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean
          location?: string
          pricing_type?: string
          rate?: number
          subcategory_id?: number
          tasker_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasker_service_areas_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "service_subcategories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasker_service_areas_tasker_id_fkey"
            columns: ["tasker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tasker_skills: {
        Row: {
          created_at: string
          experience_years: number | null
          id: string
          subcategory_id: number
          tasker_id: string
        }
        Insert: {
          created_at?: string
          experience_years?: number | null
          id?: string
          subcategory_id: number
          tasker_id: string
        }
        Update: {
          created_at?: string
          experience_years?: number | null
          id?: string
          subcategory_id?: number
          tasker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasker_skills_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "service_subcategories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasker_skills_tasker_id_fkey"
            columns: ["tasker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      tasks: {
        Row: {
          accepted_bid_id: string | null
          attachments: string[] | null
          budget: number
          budget_type: string | null
          category: string | null
          category_slug: string | null
          client_id: string
          completion_evidence: Json | null
          completion_requested_at: string | null
          created_at: string
          date_option: string | null
          description: string
          estimated_hours: number | null
          has_preferred_time: boolean | null
          hourly_rate: number | null
          id: string
          is_urgent: boolean
          latitude: number | null
          location: string | null
          location_type: string | null
          longitude: number | null
          max_budget: number | null
          min_budget: number | null
          preferred_tasker_id: string | null
          preferred_time: string | null
          requirements: string[] | null
          review_deadline: string | null
          specific_date: string | null
          status: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at: string
        }
        Insert: {
          accepted_bid_id?: string | null
          attachments?: string[] | null
          budget: number
          budget_type?: string | null
          category?: string | null
          category_slug?: string | null
          client_id: string
          completion_evidence?: Json | null
          completion_requested_at?: string | null
          created_at?: string
          date_option?: string | null
          description: string
          estimated_hours?: number | null
          has_preferred_time?: boolean | null
          hourly_rate?: number | null
          id?: string
          is_urgent?: boolean
          latitude?: number | null
          location?: string | null
          location_type?: string | null
          longitude?: number | null
          max_budget?: number | null
          min_budget?: number | null
          preferred_tasker_id?: string | null
          preferred_time?: string | null
          requirements?: string[] | null
          review_deadline?: string | null
          specific_date?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at?: string
        }
        Update: {
          accepted_bid_id?: string | null
          attachments?: string[] | null
          budget?: number
          budget_type?: string | null
          category?: string | null
          category_slug?: string | null
          client_id?: string
          completion_evidence?: Json | null
          completion_requested_at?: string | null
          created_at?: string
          date_option?: string | null
          description?: string
          estimated_hours?: number | null
          has_preferred_time?: boolean | null
          hourly_rate?: number | null
          id?: string
          is_urgent?: boolean
          latitude?: number | null
          location?: string | null
          location_type?: string | null
          longitude?: number | null
          max_budget?: number | null
          min_budget?: number | null
          preferred_tasker_id?: string | null
          preferred_time?: string | null
          requirements?: string[] | null
          review_deadline?: string | null
          specific_date?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_tasks_accepted_bid"
            columns: ["accepted_bid_id"]
            isOneToOne: false
            referencedRelation: "bids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_category_slug_fkey"
            columns: ["category_slug"]
            isOneToOne: false
            referencedRelation: "service_subcategories"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "tasks_client_id_profiles_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallet_ledger: {
        Row: {
          amount: number
          created_at: string
          currency: string
          direction: string
          external_event_id: string | null
          external_provider: string | null
          external_reference: string | null
          id: string
          meta: Json | null
          occurred_at: string | null
          ref_id: string | null
          ref_type: string | null
          status: string
          type: Database["public"]["Enums"]["wallet_entry_type"]
          wallet_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          direction?: string
          external_event_id?: string | null
          external_provider?: string | null
          external_reference?: string | null
          id?: string
          meta?: Json | null
          occurred_at?: string | null
          ref_id?: string | null
          ref_type?: string | null
          status?: string
          type: Database["public"]["Enums"]["wallet_entry_type"]
          wallet_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          direction?: string
          external_event_id?: string | null
          external_provider?: string | null
          external_reference?: string | null
          id?: string
          meta?: Json | null
          occurred_at?: string | null
          ref_id?: string | null
          ref_type?: string | null
          status?: string
          type?: Database["public"]["Enums"]["wallet_entry_type"]
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_ledger_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          currency: string
          held_balance: number
          id: string
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          balance?: number
          created_at?: string
          currency?: string
          held_balance?: number
          id?: string
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          balance?: number
          created_at?: string
          currency?: string
          held_balance?: number
          id?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      webhook_inbox: {
        Row: {
          created_at: string
          error_message: string | null
          event_id: string
          event_type: string | null
          id: string
          payload: Json
          processed_at: string | null
          provider: string
          received_at: string
          status: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          event_id: string
          event_type?: string | null
          id?: string
          payload?: Json
          processed_at?: string | null
          provider: string
          received_at?: string
          status?: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          event_id?: string
          event_type?: string | null
          id?: string
          payload?: Json
          processed_at?: string | null
          provider?: string
          received_at?: string
          status?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_bid_and_create_escrow: {
        Args: {
          p_bid_id: string
          p_escrow_amount: number
          p_platform_fee_percent?: number
          p_tradesafe_transaction_id: string
        }
        Returns: {
          bid_id: string
          client_id: string
          escrow_id: string
          task_id: string
          tasker_id: string
        }[]
      }
      calculate_held_balance_from_escrows: {
        Args: { p_user_id: string }
        Returns: number
      }
      create_notification: {
        Args: {
          p_bid_id?: string
          p_message: string
          p_metadata?: Json
          p_task_id?: string
          p_title: string
          p_type: Database["public"]["Enums"]["notification_type"]
          p_user_id: string
        }
        Returns: string
      }
      get_active_strike_count: { Args: { p_user_id: string }; Returns: number }
      get_leaderboard: {
        Args: { limit_count?: number; time_period?: string }
        Returns: {
          avatar_url: string
          completed_tasks: number
          first_name: string
          last_name: string
          rank: number
          rating: number
          total_earned: number
          total_reviews: number
          user_id: string
        }[]
      }
      get_or_create_referral_code: {
        Args: { user_uuid: string }
        Returns: string
      }
      get_or_create_user_token: { Args: { user_uuid: string }; Returns: string }
      get_public_profile: {
        Args: { profile_user_id: string }
        Returns: {
          avatar_url: string
          bio: string
          created_at: string
          first_name: string
          kyc_status: Database["public"]["Enums"]["kyc_status"]
          last_name: string
          location: string
          rating: number
          role: Database["public"]["Enums"]["app_role"]
          total_reviews: number
          user_id: string
        }[]
      }
      get_public_profiles: {
        Args: { profile_user_ids: string[] }
        Returns: {
          avatar_url: string
          bio: string
          created_at: string
          first_name: string
          kyc_status: Database["public"]["Enums"]["kyc_status"]
          last_name: string
          location: string
          rating: number
          role: Database["public"]["Enums"]["app_role"]
          total_reviews: number
          user_id: string
        }[]
      }
      get_task_bid_count: { Args: { task_uuid: string }; Returns: number }
      get_task_bid_counts: {
        Args: { task_uuids: string[] }
        Returns: {
          bid_count: number
          task_id: string
        }[]
      }
      get_task_bids: {
        Args: { task_uuid: string }
        Returns: {
          amount: number
          attachments: string[]
          avatar_url: string
          created_at: string
          eta_days: number
          first_name: string
          id: string
          kyc_status: Database["public"]["Enums"]["kyc_status"]
          last_name: string
          message: string
          rating: number
          status: Database["public"]["Enums"]["bid_status"]
          task_id: string
          tasker_id: string
          total_reviews: number
          updated_at: string
        }[]
      }
      get_top_earners_this_week: {
        Args: { limit_count?: number }
        Returns: {
          avatar_url: string
          completed_tasks: number
          first_name: string
          last_name: string
          rating: number
          total_earned: number
          total_reviews: number
          user_id: string
        }[]
      }
      get_user_role: {
        Args: { user_uuid: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      insert_ledger_entry: {
        Args: {
          p_amount: number
          p_direction?: string
          p_external_event_id?: string
          p_external_provider?: string
          p_external_reference?: string
          p_meta?: Json
          p_occurred_at?: string
          p_ref_id?: string
          p_ref_type?: string
          p_type: string
          p_wallet_id: string
        }
        Returns: string
      }
      is_assigned_tasker: {
        Args: { task_uuid: string; user_uuid: string }
        Returns: boolean
      }
      is_escalation_participant: {
        Args: { amendment_uuid: string; user_uuid: string }
        Returns: boolean
      }
      is_task_in_exclusive_window: {
        Args: { task_row: Database["public"]["Tables"]["tasks"]["Row"] }
        Returns: boolean
      }
      is_task_owner: {
        Args: { task_uuid: string; user_uuid: string }
        Returns: boolean
      }
      is_task_participant: {
        Args: { task_uuid: string; user_uuid: string }
        Returns: boolean
      }
      is_user_suspended: { Args: { p_user_id: string }; Returns: boolean }
      mark_messages_as_read: {
        Args: { p_thread_id: string; p_thread_type: string }
        Returns: undefined
      }
      process_referral: {
        Args: { p_referral_code: string; p_referred_user_id: string }
        Returns: boolean
      }
      recalculate_user_rating: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      recalculate_wallet_balance: {
        Args: { p_wallet_id: string }
        Returns: undefined
      }
      update_wallet_balance: {
        Args: { amount_change: number; user_uuid: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "client" | "tasker" | "admin"
      bid_status: "pending" | "accepted" | "rejected" | "withdrawn"
      dispute_status: "open" | "resolved"
      escrow_status:
        | "pending_deposit"
        | "escrow_funded"
        | "started"
        | "releasable"
        | "released"
        | "refunded"
        | "disputed"
        | "failed"
        | "in_progress"
      kyc_status: "unverified" | "pending" | "verified"
      notification_type:
        | "bid_accepted"
        | "bid_rejected"
        | "new_bid"
        | "task_assigned"
        | "task_status_changed"
        | "task_completed"
        | "completion_requested"
        | "completion_approved"
        | "completion_rejected"
        | "dispute_created"
        | "dispute_resolved"
        | "new_message"
      package_request_status:
        | "requested"
        | "accepted"
        | "declined"
        | "inEscrow"
        | "inProgress"
        | "completionRequested"
        | "completed"
        | "disputed"
      subscription_frequency: "daily" | "weekly" | "bi-weekly" | "monthly"
      subscription_status: "active" | "paused" | "cancelled"
      task_status:
        | "open"
        | "in_escrow"
        | "in_progress"
        | "completion_requested"
        | "completed"
        | "disputed"
        | "assigned"
        | "funded"
        | "awaiting_review"
        | "cancelled_pending_refund"
        | "cancelled"
        | "amendment_requested"
        | "amendment_approved"
        | "escalated"
        | "assigned_not_funded"
        | "assigned_funded"
        | "issue_raised"
      wallet_entry_type:
        | "top_up"
        | "deposit"
        | "release"
        | "refund"
        | "withdrawal"
        | "fee"
        | "hold"
        | "release_hold"
        | "release_payout"
        | "credit"
        | "debit"
        | "adjustment"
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
    Enums: {
      app_role: ["client", "tasker", "admin"],
      bid_status: ["pending", "accepted", "rejected", "withdrawn"],
      dispute_status: ["open", "resolved"],
      escrow_status: [
        "pending_deposit",
        "escrow_funded",
        "started",
        "releasable",
        "released",
        "refunded",
        "disputed",
        "failed",
        "in_progress",
      ],
      kyc_status: ["unverified", "pending", "verified"],
      notification_type: [
        "bid_accepted",
        "bid_rejected",
        "new_bid",
        "task_assigned",
        "task_status_changed",
        "task_completed",
        "completion_requested",
        "completion_approved",
        "completion_rejected",
        "dispute_created",
        "dispute_resolved",
        "new_message",
      ],
      package_request_status: [
        "requested",
        "accepted",
        "declined",
        "inEscrow",
        "inProgress",
        "completionRequested",
        "completed",
        "disputed",
      ],
      subscription_frequency: ["daily", "weekly", "bi-weekly", "monthly"],
      subscription_status: ["active", "paused", "cancelled"],
      task_status: [
        "open",
        "in_escrow",
        "in_progress",
        "completion_requested",
        "completed",
        "disputed",
        "assigned",
        "funded",
        "awaiting_review",
        "cancelled_pending_refund",
        "cancelled",
        "amendment_requested",
        "amendment_approved",
        "escalated",
        "assigned_not_funded",
        "assigned_funded",
        "issue_raised",
      ],
      wallet_entry_type: [
        "top_up",
        "deposit",
        "release",
        "refund",
        "withdrawal",
        "fee",
        "hold",
        "release_hold",
        "release_payout",
        "credit",
        "debit",
        "adjustment",
      ],
    },
  },
} as const
