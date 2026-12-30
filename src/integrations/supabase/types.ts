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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          actor_id: string | null
          amount_cents: number | null
          category: string
          created_at: string
          description: string
          entity_id: string | null
          entity_type: string | null
          id: string
          metadata: NonNullable<Json>
          subject_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          amount_cents?: number | null
          category: string
          created_at?: string
          description?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: NonNullable<Json>
          subject_user_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          amount_cents?: number | null
          category?: string
          created_at?: string
          description?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: NonNullable<Json>
          subject_user_id?: string | null
        }
        Relationships: []
      }
      auto_renewals: {
        Row: {
          created_at: string
          family_id: string
          plan_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id: string
          plan_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          family_id?: string
          plan_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "auto_renewals_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "token_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auto_renewals_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "token_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          class_id: string
          coach_credit: boolean
          created_at: string
          credit_kind: string
          guest_name: string | null
          guest_phone: string | null
          id: string
          seat_number: number | null
          status: string
          tokens_spent: number
          user_id: string | null
          waitlisted_at: string | null
        }
        ComputedFields: never
        Insert: {
          class_id: string
          coach_credit?: boolean
          created_at?: string
          credit_kind?: string
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          seat_number?: number | null
          status?: string
          tokens_spent?: number
          user_id?: string | null
          waitlisted_at?: string | null
        }
        Update: {
          class_id?: string
          coach_credit?: boolean
          created_at?: string
          credit_kind?: string
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          seat_number?: number | null
          status?: string
          tokens_spent?: number
          user_id?: string | null
          waitlisted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      cancellation_policy: {
        Row: {
          cancel_hours: number
          fine_cents: number
          free_misses: number
          id: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancel_hours?: number
          fine_cents?: number
          free_misses?: number
          id?: boolean
          updated_at?: string
        }
        Update: {
          cancel_hours?: number
          fine_cents?: number
          free_misses?: number
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      check_ins: {
        Row: {
          booking_id: string
          checked_in_by: string | null
          created_at: string
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          checked_in_by?: string | null
          created_at?: string
          id?: string
          status?: string
        }
        Update: {
          booking_id?: string
          checked_in_by?: string | null
          created_at?: string
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "check_ins_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      class_types: {
        Row: {
          active: boolean
          created_at: string
          credit_kind: string | null
          default_capacity: number | null
          description: string
          id: string
          module_key: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          credit_kind?: string | null
          default_capacity?: number | null
          description?: string
          id?: string
          module_key: string
          name: string
          sort_order?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          credit_kind?: string | null
          default_capacity?: number | null
          description?: string
          id?: string
          module_key?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      classes: {
        Row: {
          active: boolean
          capacity: number
          class_type_id: string | null
          coach_id: string | null
          created_at: string
          duration_min: number
          id: string
          instructor: string
          is_tbd: boolean
          manual_override: boolean
          module_key: string | null
          room: string
          slot_start: string | null
          starts_at: string
          tokens_cost: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          capacity?: number
          class_type_id?: string | null
          coach_id?: string | null
          created_at?: string
          duration_min?: number
          id?: string
          instructor?: string
          is_tbd?: boolean
          manual_override?: boolean
          module_key?: string | null
          room?: string
          slot_start?: string | null
          starts_at: string
          tokens_cost?: number
        }
        Update: {
          active?: boolean
          capacity?: number
          class_type_id?: string | null
          coach_id?: string | null
          created_at?: string
          duration_min?: number
          id?: string
          instructor?: string
          is_tbd?: boolean
          manual_override?: boolean
          module_key?: string | null
          room?: string
          slot_start?: string | null
          starts_at?: string
          tokens_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "classes_class_type_id_fkey"
            columns: ["class_type_id"]
            isOneToOne: false
            referencedRelation: "class_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classes_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clip_orders: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          description: string
          external_ref: string | null
          fulfilled: boolean
          id: string
          items: Json | null
          kind: string
          metadata: Json | null
          payment_request_id: string | null
          plan_id: string | null
          product_id: string | null
          qty: number | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          currency?: string
          description: string
          external_ref?: string | null
          fulfilled?: boolean
          id?: string
          items?: Json | null
          kind: string
          metadata?: Json | null
          payment_request_id?: string | null
          plan_id?: string | null
          product_id?: string | null
          qty?: number | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          description?: string
          external_ref?: string | null
          fulfilled?: boolean
          id?: string
          items?: Json | null
          kind?: string
          metadata?: Json | null
          payment_request_id?: string | null
          plan_id?: string | null
          product_id?: string | null
          qty?: number | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clip_orders_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "token_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clip_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_rate_tiers: {
        Row: {
          coach_id: string
          created_at: string
          id: string
          min_attendance: number
          rate_cents: number
        }
        ComputedFields: never
        Insert: {
          coach_id: string
          created_at?: string
          id?: string
          min_attendance: number
          rate_cents: number
        }
        Update: {
          coach_id?: string
          created_at?: string
          id?: string
          min_attendance?: number
          rate_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "coach_rate_tiers_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coaches: {
        Row: {
          active: boolean
          bio: string
          id: string
          image_url: string | null
          name: string
          sort_order: number
          specialty: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          bio?: string
          id?: string
          image_url?: string | null
          name: string
          sort_order?: number
          specialty?: string
        }
        Update: {
          active?: boolean
          bio?: string
          id?: string
          image_url?: string | null
          name?: string
          sort_order?: number
          specialty?: string
        }
        Relationships: []
      }
      coupon_redemptions: {
        Row: {
          coupon_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          coupon_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          id: string
          kind: string
          max_uses: number | null
          max_uses_per_user: number | null
          new_clients_only: boolean
          reward_tokens: number
          times_used: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          id?: string
          kind?: string
          max_uses?: number | null
          max_uses_per_user?: number | null
          new_clients_only?: boolean
          reward_tokens?: number
          times_used?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          id?: string
          kind?: string
          max_uses?: number | null
          max_uses_per_user?: number | null
          new_clients_only?: boolean
          reward_tokens?: number
          times_used?: number
        }
        Relationships: []
      }
      credit_lots: {
        Row: {
          created_at: string
          credit_kind: string
          expires_at: string | null
          granted: number
          id: string
          label: string
          remaining: number
          starts_at: string | null
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credit_kind?: string
          expires_at?: string | null
          granted: number
          id?: string
          label?: string
          remaining: number
          starts_at?: string | null
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          credit_kind?: string
          expires_at?: string | null
          granted?: number
          id?: string
          label?: string
          remaining?: number
          starts_at?: string | null
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      cron_secrets: {
        Row: {
          name: string
          secret: string
        }
        ComputedFields: never
        Insert: {
          name: string
          secret?: string
        }
        Update: {
          name?: string
          secret?: string
        }
        Relationships: []
      }
      inventory_movements: {
        Row: {
          created_at: string
          created_by: string | null
          delta: number
          id: string
          product_id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          delta: number
          id?: string
          product_id: string
          reason?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          delta?: number
          id?: string
          product_id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message?: string
          name: string
          phone?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          phone?: string | null
        }
        Relationships: []
      }
      membership_fees: {
        Row: {
          amount_cents: number
          booking_id: string | null
          charged_at: string | null
          created_at: string
          created_by: string | null
          cycle_end: string | null
          id: string
          kind: string
          paid_method: string | null
          reason: string
          renewal_plan_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          booking_id?: string | null
          charged_at?: string | null
          created_at?: string
          created_by?: string | null
          cycle_end?: string | null
          id?: string
          kind?: string
          paid_method?: string | null
          reason?: string
          renewal_plan_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          booking_id?: string | null
          charged_at?: string | null
          created_at?: string
          created_by?: string | null
          cycle_end?: string | null
          id?: string
          kind?: string
          paid_method?: string | null
          reason?: string
          renewal_plan_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_fees_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membership_fees_renewal_plan_id_fkey"
            columns: ["renewal_plan_id"]
            isOneToOne: false
            referencedRelation: "token_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_freezes: {
        Row: {
          created_at: string
          created_by: string | null
          days: number
          id: string
          transaction_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          days: number
          id?: string
          transaction_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          days?: number
          id?: string
          transaction_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_freezes_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_reminders: {
        Row: {
          cycle_end: string
          family_id: string | null
          sent_at: string
          template: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cycle_end: string
          family_id?: string | null
          sent_at?: string
          template: string
          user_id: string
        }
        Update: {
          cycle_end?: string
          family_id?: string | null
          sent_at?: string
          template?: string
          user_id?: string
        }
        Relationships: []
      }
      membership_requests: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          id: string
          notes: string | null
          plan_id: string
          requested_at: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          id?: string
          notes?: string | null
          plan_id: string
          requested_at?: string
          status?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          id?: string
          notes?: string | null
          plan_id?: string
          requested_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_requests_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membership_requests_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "token_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      merch_pickup_waivers: {
        Row: {
          full_name: string
          id: string
          sale_id: string
          signature_data: string
          signed_at: string
          staff_id: string | null
        }
        ComputedFields: never
        Insert: {
          full_name?: string
          id?: string
          sale_id: string
          signature_data: string
          signed_at?: string
          staff_id?: string | null
        }
        Update: {
          full_name?: string
          id?: string
          sale_id?: string
          signature_data?: string
          signed_at?: string
          staff_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "merch_pickup_waivers_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "pos_sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merch_pickup_waivers_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      no_shows: {
        Row: {
          booking_id: string | null
          created_at: string
          cycle_closed: boolean
          fee_id: string | null
          id: string
          kind: string
          user_id: string
          waived: boolean
          waived_at: string | null
          waived_by: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string
          cycle_closed?: boolean
          fee_id?: string | null
          id?: string
          kind: string
          user_id: string
          waived?: boolean
          waived_at?: string | null
          waived_by?: string | null
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          cycle_closed?: boolean
          fee_id?: string | null
          id?: string
          kind?: string
          user_id?: string
          waived?: boolean
          waived_at?: string | null
          waived_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "no_shows_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "no_shows_fee_id_fkey"
            columns: ["fee_id"]
            isOneToOne: false
            referencedRelation: "membership_fees"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_adjustments: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string | null
          id: string
          reason: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string
          staff_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_adjustments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_period_hours: {
        Row: {
          created_at: string
          hours: number
          id: string
          period_end: string
          period_start: string
          source: string
          staff_id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hours?: number
          id?: string
          period_end: string
          period_start: string
          source?: string
          staff_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          hours?: number
          id?: string
          period_end?: string
          period_start?: string
          source?: string
          staff_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payroll_period_hours_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_sale_items: {
        Row: {
          description: string
          id: string
          product_id: string | null
          qty: number
          sale_id: string
          unit_price_cents: number
        }
        ComputedFields: never
        Insert: {
          description?: string
          id?: string
          product_id?: string | null
          qty?: number
          sale_id: string
          unit_price_cents?: number
        }
        Update: {
          description?: string
          id?: string
          product_id?: string | null
          qty?: number
          sale_id?: string
          unit_price_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "pos_sale_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "pos_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_sales: {
        Row: {
          brand: string | null
          created_at: string
          external_ref: string | null
          id: string
          order_code: string | null
          payment_method: string
          payment_split: Json | null
          refunded_at: string | null
          sold_by: string | null
          status: string
          total_cents: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          created_at?: string
          external_ref?: string | null
          id?: string
          order_code?: string | null
          payment_method?: string
          payment_split?: Json | null
          refunded_at?: string | null
          sold_by?: string | null
          status?: string
          total_cents?: number
          user_id?: string | null
        }
        Update: {
          brand?: string | null
          created_at?: string
          external_ref?: string | null
          id?: string
          order_code?: string | null
          payment_method?: string
          payment_split?: Json | null
          refunded_at?: string | null
          sold_by?: string | null
          status?: string
          total_cents?: number
          user_id?: string | null
        }
        Relationships: []
      }
      pos_terminal_payments: {
        Row: {
          amount_cents: number
          amount_paid_cents: number | null
          brand: string
          card_brand: string | null
          card_last4: string | null
          clip_refund_id: string | null
          clip_status: string | null
          created_at: string
          deliver_now: boolean
          error: string | null
          id: string
          items: NonNullable<Json>
          other_cents: number
          other_method: string | null
          pinpad_request_id: string | null
          plans: NonNullable<Json>
          refund_amount_cents: number | null
          refund_reason: string | null
          refunded_at: string | null
          refunded_by: string | null
          sale_id: string | null
          serial_number: string
          sold_by: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          amount_paid_cents?: number | null
          brand: string
          card_brand?: string | null
          card_last4?: string | null
          clip_refund_id?: string | null
          clip_status?: string | null
          created_at?: string
          deliver_now?: boolean
          error?: string | null
          id?: string
          items?: NonNullable<Json>
          other_cents?: number
          other_method?: string | null
          pinpad_request_id?: string | null
          plans?: NonNullable<Json>
          refund_amount_cents?: number | null
          refund_reason?: string | null
          refunded_at?: string | null
          refunded_by?: string | null
          sale_id?: string | null
          serial_number: string
          sold_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount_cents?: number
          amount_paid_cents?: number | null
          brand?: string
          card_brand?: string | null
          card_last4?: string | null
          clip_refund_id?: string | null
          clip_status?: string | null
          created_at?: string
          deliver_now?: boolean
          error?: string | null
          id?: string
          items?: NonNullable<Json>
          other_cents?: number
          other_method?: string | null
          pinpad_request_id?: string | null
          plans?: NonNullable<Json>
          refund_amount_cents?: number | null
          refund_reason?: string | null
          refunded_at?: string | null
          refunded_by?: string | null
          sale_id?: string | null
          serial_number?: string
          sold_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pos_terminal_payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "pos_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_terminals: {
        Row: {
          active: boolean
          brand: string
          label: string
          serial_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          brand: string
          label: string
          serial_number?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          brand?: string
          label?: string
          serial_number?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          active: boolean
          brand: string
          category: string
          cost_cents: number
          created_at: string
          description: string
          expires_at: string | null
          id: string
          image_url: string | null
          low_stock_threshold: number
          name: string
          price_cents: number
          sku: string | null
          stock: number
          unit: string
          unit_size: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          brand?: string
          category?: string
          cost_cents?: number
          created_at?: string
          description?: string
          expires_at?: string | null
          id?: string
          image_url?: string | null
          low_stock_threshold?: number
          name: string
          price_cents?: number
          sku?: string | null
          stock?: number
          unit?: string
          unit_size?: string
        }
        Update: {
          active?: boolean
          brand?: string
          category?: string
          cost_cents?: number
          created_at?: string
          description?: string
          expires_at?: string | null
          id?: string
          image_url?: string | null
          low_stock_threshold?: number
          name?: string
          price_cents?: number
          sku?: string | null
          stock?: number
          unit?: string
          unit_size?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          admin_notes: string
          birth_date: string | null
          created_at: string
          email: string
          full_name: string
          health_notes: string | null
          id: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string
          birth_date?: string | null
          created_at?: string
          email?: string
          full_name?: string
          health_notes?: string | null
          id: string
          phone?: string | null
        }
        Update: {
          admin_notes?: string
          birth_date?: string | null
          created_at?: string
          email?: string
          full_name?: string
          health_notes?: string | null
          id?: string
          phone?: string | null
        }
        Relationships: []
      }
      renewal_opt_outs: {
        Row: {
          cycle_end: string
          decided_at: string
          family_id: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cycle_end: string
          decided_at?: string
          family_id?: string | null
          id?: string
          user_id: string
        }
        Update: {
          cycle_end?: string
          decided_at?: string
          family_id?: string | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_cards: {
        Row: {
          auto_renew: boolean
          brand: string
          consent_accepted_at: string
          created_at: string
          customer_id: string
          last4: string
          payment_method_id: string
          provider: string
          renewal_plan_id: string | null
          stripe_env: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_renew?: boolean
          brand?: string
          consent_accepted_at?: string
          created_at?: string
          customer_id: string
          last4?: string
          payment_method_id: string
          provider?: string
          renewal_plan_id?: string | null
          stripe_env?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_renew?: boolean
          brand?: string
          consent_accepted_at?: string
          created_at?: string
          customer_id?: string
          last4?: string
          payment_method_id?: string
          provider?: string
          renewal_plan_id?: string | null
          stripe_env?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_cards_renewal_plan_id_fkey"
            columns: ["renewal_plan_id"]
            isOneToOne: false
            referencedRelation: "token_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_blackouts: {
        Row: {
          created_at: string
          created_by: string | null
          day: string
          id: string
          module_key: string
          note: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          day: string
          id?: string
          module_key: string
          note?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day?: string
          id?: string
          module_key?: string
          note?: string
        }
        Relationships: []
      }
      schedule_slot_blocks: {
        Row: {
          created_at: string
          created_by: string | null
          day: string
          id: string
          module_key: string
          start_time: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          day: string
          id?: string
          module_key: string
          start_time: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day?: string
          id?: string
          module_key?: string
          start_time?: string
        }
        Relationships: []
      }
      schedule_templates: {
        Row: {
          active: boolean
          actual_start: string | null
          capacity: number
          class_type_id: string | null
          coach_id: string | null
          created_at: string
          duration_min: number
          id: string
          is_rotation: boolean
          is_tbd: boolean
          module_key: string
          month: string
          room: string
          start_time: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          actual_start?: string | null
          capacity?: number
          class_type_id?: string | null
          coach_id?: string | null
          created_at?: string
          duration_min?: number
          id?: string
          is_rotation?: boolean
          is_tbd?: boolean
          module_key: string
          month?: string
          room?: string
          start_time: string
          weekday: number
        }
        Update: {
          active?: boolean
          actual_start?: string | null
          capacity?: number
          class_type_id?: string | null
          coach_id?: string | null
          created_at?: string
          duration_min?: number
          id?: string
          is_rotation?: boolean
          is_tbd?: boolean
          module_key?: string
          month?: string
          room?: string
          start_time?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "schedule_templates_class_type_id_fkey"
            columns: ["class_type_id"]
            isOneToOne: false
            referencedRelation: "class_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_templates_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_claims: {
        Row: {
          created_at: string
          for_date: string
          id: string
          shift_slot_id: string
          staff_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          for_date?: string
          id?: string
          shift_slot_id: string
          staff_id: string
          status?: string
        }
        Update: {
          created_at?: string
          for_date?: string
          id?: string
          shift_slot_id?: string
          staff_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "shift_claims_shift_slot_id_fkey"
            columns: ["shift_slot_id"]
            isOneToOne: false
            referencedRelation: "shift_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_claims_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_slots: {
        Row: {
          active: boolean
          created_at: string
          end_time: string
          id: string
          notes: string
          role_needed: Database["public"]["Enums"]["app_role"]
          spots_needed: number
          start_time: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          end_time: string
          id?: string
          notes?: string
          role_needed?: Database["public"]["Enums"]["app_role"]
          spots_needed?: number
          start_time: string
          weekday: number
        }
        Update: {
          active?: boolean
          created_at?: string
          end_time?: string
          id?: string
          notes?: string
          role_needed?: Database["public"]["Enums"]["app_role"]
          spots_needed?: number
          start_time?: string
          weekday?: number
        }
        Relationships: []
      }
      site_modules: {
        Row: {
          bookable: boolean
          category: string
          description: string
          enabled: boolean
          key: string
          long_description: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          bookable?: boolean
          category?: string
          description?: string
          enabled?: boolean
          key: string
          long_description?: string
          name: string
          sort_order?: number
        }
        Update: {
          bookable?: boolean
          category?: string
          description?: string
          enabled?: boolean
          key?: string
          long_description?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      staff_profiles: {
        Row: {
          active: boolean
          class_credits_enabled: boolean
          color: string | null
          created_at: string
          email: string
          full_name: string
          hourly_rate_cents: number
          id: string
          phone: string | null
          photo_url: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string | null
          weekly_class_credits: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          class_credits_enabled?: boolean
          color?: string | null
          created_at?: string
          email?: string
          full_name: string
          hourly_rate_cents?: number
          id?: string
          phone?: string | null
          photo_url?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string | null
          weekly_class_credits?: number
        }
        Update: {
          active?: boolean
          class_credits_enabled?: boolean
          color?: string | null
          created_at?: string
          email?: string
          full_name?: string
          hourly_rate_cents?: number
          id?: string
          phone?: string | null
          photo_url?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string | null
          weekly_class_credits?: number
        }
        Relationships: []
      }
      time_clock_entries: {
        Row: {
          created_at: string
          id: string
          latitude: number | null
          longitude: number | null
          note: string
          photo_url: string | null
          staff_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          note?: string
          photo_url?: string | null
          staff_id: string
          type: string
        }
        Update: {
          created_at?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          note?: string
          photo_url?: string | null
          staff_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_clock_entries_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      token_ledger: {
        Row: {
          created_at: string
          created_by: string | null
          credit_kind: string
          delta: number
          id: string
          reason: string
          transaction_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          credit_kind?: string
          delta: number
          id?: string
          reason?: string
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          credit_kind?: string
          delta?: number
          id?: string
          reason?: string
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "token_ledger_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      token_plans: {
        Row: {
          active: boolean
          available_from: string | null
          available_until: string | null
          card_renewable: boolean
          category: string
          clip_recurring_link_url: string | null
          compare_at_price_cents: number | null
          created_at: string
          credit_kind: string
          currency: string
          daily_class_limit: number | null
          description: string
          excludes: string
          id: string
          includes: string
          is_promo: boolean
          is_staff_only: boolean
          max_sales: number | null
          membership_starts_at: string | null
          name: string
          new_clients_only: boolean
          no_show_penalty: boolean
          price_cents: number
          purchasable_once: boolean
          recurring: boolean
          renews_plan_id: string | null
          sort_order: number
          stripe_price_id: string
          subtitle: string
          terms: string
          tokens: number
          validity_days: number | null
          validity_months: number | null
          weekly_class_limit: number | null
          welcome_gift: boolean
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          available_from?: string | null
          available_until?: string | null
          card_renewable?: boolean
          category?: string
          clip_recurring_link_url?: string | null
          compare_at_price_cents?: number | null
          created_at?: string
          credit_kind?: string
          currency?: string
          daily_class_limit?: number | null
          description?: string
          excludes?: string
          id?: string
          includes?: string
          is_promo?: boolean
          is_staff_only?: boolean
          max_sales?: number | null
          membership_starts_at?: string | null
          name: string
          new_clients_only?: boolean
          no_show_penalty?: boolean
          price_cents: number
          purchasable_once?: boolean
          recurring?: boolean
          renews_plan_id?: string | null
          sort_order?: number
          stripe_price_id?: string
          subtitle?: string
          terms?: string
          tokens: number
          validity_days?: number | null
          validity_months?: number | null
          weekly_class_limit?: number | null
          welcome_gift?: boolean
        }
        Update: {
          active?: boolean
          available_from?: string | null
          available_until?: string | null
          card_renewable?: boolean
          category?: string
          clip_recurring_link_url?: string | null
          compare_at_price_cents?: number | null
          created_at?: string
          credit_kind?: string
          currency?: string
          daily_class_limit?: number | null
          description?: string
          excludes?: string
          id?: string
          includes?: string
          is_promo?: boolean
          is_staff_only?: boolean
          max_sales?: number | null
          membership_starts_at?: string | null
          name?: string
          new_clients_only?: boolean
          no_show_penalty?: boolean
          price_cents?: number
          purchasable_once?: boolean
          recurring?: boolean
          renews_plan_id?: string | null
          sort_order?: number
          stripe_price_id?: string
          subtitle?: string
          terms?: string
          tokens?: number
          validity_days?: number | null
          validity_months?: number | null
          weekly_class_limit?: number | null
          welcome_gift?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "token_plans_renews_plan_id_fkey"
            columns: ["renews_plan_id"]
            isOneToOne: false
            referencedRelation: "token_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          access_ends_at: string | null
          access_starts_at: string | null
          amount_cents: number
          created_at: string
          currency: string
          external_ref: string | null
          id: string
          payment_method: string
          payment_split: Json | null
          plan_id: string | null
          refund_amount_cents: number | null
          refunded_at: string | null
          status: string
          tokens: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_ends_at?: string | null
          access_starts_at?: string | null
          amount_cents?: number
          created_at?: string
          currency?: string
          external_ref?: string | null
          id?: string
          payment_method?: string
          payment_split?: Json | null
          plan_id?: string | null
          refund_amount_cents?: number | null
          refunded_at?: string | null
          status?: string
          tokens?: number
          user_id: string
        }
        Update: {
          access_ends_at?: string | null
          access_starts_at?: string | null
          amount_cents?: number
          created_at?: string
          currency?: string
          external_ref?: string | null
          id?: string
          payment_method?: string
          payment_split?: Json | null
          plan_id?: string | null
          refund_amount_cents?: number | null
          refunded_at?: string | null
          status?: string
          tokens?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "token_plans"
            referencedColumns: ["id"]
          },
        ]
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
      waiver_signatures: {
        Row: {
          full_name: string
          signature_data: string
          signed_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          full_name?: string
          signature_data: string
          signed_at?: string
          user_id: string
        }
        Update: {
          full_name?: string
          signature_data?: string
          signed_at?: string
          user_id?: string
        }
        Relationships: []
      }
      weekend_coach_rotation: {
        Row: {
          coach_id: string
          created_at: string
          day_of_week: number
          id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          coach_id: string
          created_at?: string
          day_of_week: number
          id?: string
          position: number
        }
        Update: {
          coach_id?: string
          created_at?: string
          day_of_week?: number
          id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "weekend_coach_rotation_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "staff_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adjust_stock: {
        Args: { _delta: number; _product_id: string; _reason: string }
        Returns: {
          active: boolean
          brand: string
          category: string
          cost_cents: number
          created_at: string
          description: string
          expires_at: string | null
          id: string
          image_url: string | null
          low_stock_threshold: number
          name: string
          price_cents: number
          sku: string | null
          stock: number
          unit: string
          unit_size: string
        }
        SetofOptions: {
          from: "*"
          to: "products"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_add_guest: {
        Args: {
          _class_id: string
          _guest_name: string
          _guest_phone?: string
          _seat?: number
        }
        Returns: {
          class_id: string
          coach_credit: boolean
          created_at: string
          credit_kind: string
          guest_name: string | null
          guest_phone: string | null
          id: string
          seat_number: number | null
          status: string
          tokens_spent: number
          user_id: string | null
          waitlisted_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_adjust_tokens: {
        Args: {
          _credit_kind?: string
          _delta: number
          _reason: string
          _user_id: string
        }
        Returns: number
      }
      admin_book_class: {
        Args: { _class_id: string; _seat?: number; _user_id: string }
        Returns: {
          class_id: string
          coach_credit: boolean
          created_at: string
          credit_kind: string
          guest_name: string | null
          guest_phone: string | null
          id: string
          seat_number: number | null
          status: string
          tokens_spent: number
          user_id: string | null
          waitlisted_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_purchase_plan: {
        Args: { _payment_method: string; _plan_id: string; _user_id: string }
        Returns: string
      }
      admin_set_membership_period: {
        Args: { _ends_on: string; _starts_on: string; _transaction_id: string }
        Returns: string
      }
      assert_weekly_limit: {
        Args: { _at: string; _cost: number; _kind: string; _user_id: string }
        Returns: undefined
      }
      birthday_in_year: { Args: { _bd: string; _y: number }; Returns: string }
      book_class:
        | {
            Args: { _class_id: string }
            Returns: {
              class_id: string
              coach_credit: boolean
              created_at: string
              credit_kind: string
              guest_name: string | null
              guest_phone: string | null
              id: string
              seat_number: number | null
              status: string
              tokens_spent: number
              user_id: string | null
              waitlisted_at: string | null
            }
            SetofOptions: {
              from: "*"
              to: "bookings"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: { _class_id: string; _seat?: number; _use_credits?: boolean }
            Returns: {
              class_id: string
              coach_credit: boolean
              created_at: string
              credit_kind: string
              guest_name: string | null
              guest_phone: string | null
              id: string
              seat_number: number | null
              status: string
              tokens_spent: number
              user_id: string | null
              waitlisted_at: string | null
            }
            SetofOptions: {
              from: "*"
              to: "bookings"
              isOneToOne: true
              isSetofReturn: false
            }
          }
      booking_window_end: { Args: Record<PropertyKey, never>; Returns: string }
      can_view_coach: { Args: { _coach_id: string }; Returns: boolean }
      cancel_booking: {
        Args: { _booking_id: string }
        Returns: {
          class_id: string
          coach_credit: boolean
          created_at: string
          credit_kind: string
          guest_name: string | null
          guest_phone: string | null
          id: string
          seat_number: number | null
          status: string
          tokens_spent: number
          user_id: string | null
          waitlisted_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      class_credit_kind: { Args: { _class_id: string }; Returns: string }
      class_occupancy_batch: {
        Args: { _class_ids: string[] }
        Returns: {
          class_id: string
          taken: number
          waitlisted: number
        }[]
      }
      class_seats_taken: { Args: { _class_id: string }; Returns: number }
      class_taken_seats: { Args: { _class_id: string }; Returns: number[] }
      class_waitlist_count: { Args: { _class_id: string }; Returns: number }
      clear_check_in: { Args: { _booking_id: string }; Returns: boolean }
      client_membership_periods: {
        Args: { _user_id: string }
        Returns: {
          amount_cents: number
          created_at: string
          ends_at: string
          payment_method: string
          plan_name: string
          starts_at: string
          transaction_id: string
        }[]
      }
      client_place_order:
        | { Args: { _items: Json }; Returns: string }
        | { Args: { _items: Json; _note?: string }; Returns: string }
      coach_book_class: {
        Args: { _class_id: string; _seat?: number }
        Returns: {
          class_id: string
          coach_credit: boolean
          created_at: string
          credit_kind: string
          guest_name: string | null
          guest_phone: string | null
          id: string
          seat_number: number | null
          status: string
          tokens_spent: number
          user_id: string | null
          waitlisted_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      coach_cancel_booking: {
        Args: { _booking_id: string }
        Returns: {
          class_id: string
          coach_credit: boolean
          created_at: string
          credit_kind: string
          guest_name: string | null
          guest_phone: string | null
          id: string
          seat_number: number | null
          status: string
          tokens_spent: number
          user_id: string | null
          waitlisted_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      coach_class_roster: {
        Args: { _class_id: string }
        Returns: {
          birthday_soon: boolean
          booking_id: string
          checked_in: boolean
          checkin_status: string
          first_visit: boolean
          full_name: string
          health_notes: string
          is_guest: boolean
          seat_number: number
          status: string
          visits: number
        }[]
      }
      coach_credit_status: { Args: Record<PropertyKey, never>; Returns: Json }
      coach_credit_usage: {
        Args: { _from: string; _to: string }
        Returns: Json
      }
      coach_credits_used: {
        Args: { _user_id: string; _week: string }
        Returns: number
      }
      coach_insights: {
        Args: { _coach_id: string; _from: string; _to: string }
        Returns: Json
      }
      coach_pay_summary: {
        Args: { _coach_id: string; _from: string; _to: string }
        Returns: Json
      }
      coach_public_schedule: {
        Args: { _coach_name: string; _days?: number }
        Returns: {
          capacity: number
          id: string
          module_key: string
          room: string
          starts_at: string
        }[]
      }
      complete_membership_request: {
        Args: { _request_id: string; _staff_id: string }
        Returns: undefined
      }
      copy_schedule_month: {
        Args: { _from_month: string; _module_key: string; _to_month: string }
        Returns: number
      }
      credit_balances: { Args: { _user_id: string }; Returns: Json }
      days_to_birthday: { Args: { _bd: string; _d: string }; Returns: number }
      due_membership_reminders: {
        Args: Record<PropertyKey, never>
        Returns: {
          auto_renew_plan: string
          email: string
          ends_at: string
          family_id: string
          full_name: string
          is_founders: boolean
          plan_name: string
          user_id: string
        }[]
      }
      due_renewals: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount_cents: number
          customer_id: string
          ends_at: string
          payment_method_id: string
          plan_id: string
          plan_name: string
          renewal_plan_id: string
          stripe_env: string
          user_id: string
        }[]
      }
      enable_auto_renewal_for: {
        Args: { _plan_id: string; _user_id: string }
        Returns: undefined
      }
      freeze_membership: {
        Args: { _days: number; _user_id: string }
        Returns: string
      }
      fulfill_merch_cart_order: {
        Args: { _external_ref: string; _items: Json; _user_id: string }
        Returns: string
      }
      fulfill_merch_order: {
        Args: {
          _external_ref: string
          _product_id: string
          _qty: number
          _user_id: string
        }
        Returns: string
      }
      fulfill_plan_purchase: {
        Args: {
          _external_ref: string
          _payment_method?: string
          _plan_id: string
          _user_id: string
        }
        Returns: string
      }
      get_weekend_coach: {
        Args: { _date: string }
        Returns: {
          coach_id: string
          coach_name: string
        }[]
      }
      grant_welcome_gift: { Args: { _user_id: string }; Returns: boolean }
      has_active_membership: { Args: { _user_id: string }; Returns: boolean }
      has_paid_purchase: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      insufficient_credit_code: { Args: { _required: string }; Returns: string }
      is_recovery: { Args: { _user_id: string }; Returns: boolean }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      join_waitlist: {
        Args: { _class_id: string }
        Returns: {
          class_id: string
          coach_credit: boolean
          created_at: string
          credit_kind: string
          guest_name: string | null
          guest_phone: string | null
          id: string
          seat_number: number | null
          status: string
          tokens_spent: number
          user_id: string | null
          waitlisted_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      leave_waitlist: {
        Args: { _booking_id: string }
        Returns: {
          class_id: string
          coach_credit: boolean
          created_at: string
          credit_kind: string
          guest_name: string | null
          guest_phone: string | null
          id: string
          seat_number: number | null
          status: string
          tokens_spent: number
          user_id: string | null
          waitlisted_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      link_existing_staff_accounts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      log_activity: {
        Args: {
          _action: string
          _amount_cents?: number
          _category: string
          _description: string
          _entity_id?: string
          _entity_type?: string
          _metadata?: Json
          _subject?: string
        }
        Returns: undefined
      }
      mark_fee_paid_at_reception: {
        Args: { _fee_id: string }
        Returns: undefined
      }
      mark_no_show: {
        Args: { _booking_id: string; _penalty_cents?: number }
        Returns: {
          booking_id: string
          checked_in_by: string | null
          created_at: string
          id: string
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "check_ins"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      membership_cycles: {
        Args: { _user_id?: string }
        Returns: {
          ends_at: string
          family_id: string
          is_daily: boolean
          plan_id: string
          plan_name: string
          starts_at: string
          stripe_subscription: boolean
          user_id: string
        }[]
      }
      membership_day_usage: {
        Args: { _at: string; _user_id: string }
        Returns: Json
      }
      membership_end: {
        Args: { _days: number; _start: string }
        Returns: string
      }
      membership_end_months: {
        Args: { _months: number; _start: string }
        Returns: string
      }
      membership_status: { Args: { _user_id: string }; Returns: Json }
      miss_status: { Args: { _user_id: string }; Returns: Json }
      move_booking: {
        Args: { _booking_id: string; _target_class_id: string }
        Returns: {
          class_id: string
          coach_credit: boolean
          created_at: string
          credit_kind: string
          guest_name: string | null
          guest_phone: string | null
          id: string
          seat_number: number | null
          status: string
          tokens_spent: number
          user_id: string | null
          waitlisted_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      my_auto_renewals: { Args: Record<PropertyKey, never>; Returns: Json }
      opt_out_renewal: { Args: { _family_id?: string }; Returns: undefined }
      person_label: { Args: { _user_id: string }; Returns: string }
      pick_credit_kind: {
        Args: { _required: string; _user_id: string }
        Returns: string
      }
      plan_purchase_block_reason: {
        Args: { _plan_id: string; _user_id: string }
        Returns: string
      }
      plan_sales_count: { Args: { _plan_id: string }; Returns: number }
      pos_apply_refund: {
        Args: {
          _by?: string
          _clip_refund_id?: string
          _id: string
          _kind: string
          _reason: string
        }
        Returns: Json
      }
      pos_checkout: {
        Args: {
          _brand?: string
          _deliver_now?: boolean
          _items: Json
          _payment_method: string
          _user_id: string
        }
        Returns: string
      }
      pos_finalize_terminal_payment: {
        Args: { _payment_id: string }
        Returns: string
      }
      pos_recent_sales: {
        Args: { _from?: string; _limit?: number; _to?: string }
        Returns: Json
      }
      pos_refund_preview: {
        Args: { _id: string; _kind: string }
        Returns: Json
      }
      pos_search_people: {
        Args: { _q: string }
        Returns: {
          email: string
          full_name: string
          id: string
          team_role: string
        }[]
      }
      pos_sell_plans_cash: {
        Args: { _payment_method?: string; _plans: Json; _user_id: string }
        Returns: number
      }
      publish_schedule_range: {
        Args: { _from: string; _module_key: string; _to: string }
        Returns: number
      }
      publish_schedule_template: {
        Args: { _module_key: string; _weeks?: number }
        Returns: number
      }
      purchase_plan: {
        Args: { _payment_method: string; _plan_id: string }
        Returns: string
      }
      purchase_validity_start: {
        Args: { _configured_start?: string; _purchased_at: string }
        Returns: string
      }
      recovery_add_credits: {
        Args: {
          _credit_kind: string
          _qty: number
          _reason?: string
          _user_id: string
        }
        Returns: number
      }
      recovery_clients: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          doris_fb: number
          doris_ul: number
          email: string
          full_name: string
          id: string
          last_activity: string
          last_session: string
          next_session: string
          phone: string
        }[]
      }
      recovery_sessions: {
        Args: { _from: string; _to: string }
        Returns: {
          booking_id: string
          checked_in: boolean
          class_type: string
          client_email: string
          client_name: string
          credit_kind: string
          price_cents: number
          starts_at: string
          status: string
        }[]
      }
      redeem_coupon: { Args: { _code: string }; Returns: number }
      refund_booking_credit: {
        Args: { p_booking_id: string; p_reason: string }
        Returns: undefined
      }
      register_falta: {
        Args: { _booking_id: string; _kind: string; _user_id: string }
        Returns: string
      }
      renewable_plan_for: {
        Args: { _family_id: string }
        Returns: {
          active: boolean
          available_from: string | null
          available_until: string | null
          card_renewable: boolean
          category: string
          clip_recurring_link_url: string | null
          compare_at_price_cents: number | null
          created_at: string
          credit_kind: string
          currency: string
          daily_class_limit: number | null
          description: string
          excludes: string
          id: string
          includes: string
          is_promo: boolean
          is_staff_only: boolean
          max_sales: number | null
          membership_starts_at: string | null
          name: string
          new_clients_only: boolean
          no_show_penalty: boolean
          price_cents: number
          purchasable_once: boolean
          recurring: boolean
          renews_plan_id: string | null
          sort_order: number
          stripe_price_id: string
          subtitle: string
          terms: string
          tokens: number
          validity_days: number | null
          validity_months: number | null
          weekly_class_limit: number | null
          welcome_gift: boolean
        }
        SetofOptions: {
          from: "*"
          to: "token_plans"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      renewal_status: { Args: { _user_id: string }; Returns: Json }
      reschedule_class: {
        Args: { _class_id: string; _start_time: string }
        Returns: string
      }
      set_auto_renewal: {
        Args: { _enabled: boolean; _plan_id: string }
        Returns: undefined
      }
      set_class_type: {
        Args: { _class_id: string; _class_type_id: string }
        Returns: string
      }
      set_client_details: {
        Args: { _birth_date: string; _health_notes: string; _user_id: string }
        Returns: undefined
      }
      set_schedule_slot_block: {
        Args: {
          _blocked: boolean
          _day: string
          _module_key: string
          _start_time: string
        }
        Returns: number
      }
      staff_worked_seconds: {
        Args: { _from: string; _staff_id: string; _to: string }
        Returns: number
      }
      studio_week_start: { Args: { _at: string }; Returns: string }
      token_balance: { Args: { _user_id: string }; Returns: number }
      token_balance_kind: {
        Args: { _kind: string; _user_id: string }
        Returns: number
      }
      user_daily_class_limit: {
        Args: { _at: string; _user_id: string }
        Returns: number
      }
      waive_membership_fee: { Args: { _fee_id: string }; Returns: undefined }
      waive_no_show: { Args: { _no_show_id: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "user" | "staff" | "coach" | "recovery"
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
      app_role: ["admin", "user", "staff", "coach", "recovery"],
    },
  },
} as const
