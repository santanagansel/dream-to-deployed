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
      account_transfers: {
        Row: {
          amount: number
          created_at: string
          description: string
          destination_id: string
          id: string
          source_id: string
          transfer_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string
          destination_id: string
          id?: string
          source_id: string
          transfer_date: string
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          destination_id?: string
          id?: string
          source_id?: string
          transfer_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_transfers_destination_id_user_id_fkey"
            columns: ["destination_id", "user_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "account_transfers_source_id_user_id_fkey"
            columns: ["source_id", "user_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      announcements: {
        Row: {
          active: boolean
          created_at: string
          id: string
          kind: string
          message: string
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          kind?: string
          message?: string
          title: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          kind?: string
          message?: string
          title?: string
        }
        Relationships: []
      }
      app_downloads: {
        Row: {
          active: boolean
          created_at: string
          description: string
          file_name: string
          file_path: string
          file_size: number
          id: string
          title: string
          version: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string
          file_name: string
          file_path: string
          file_size: number
          id?: string
          title: string
          version?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          title?: string
          version?: string
        }
        Relationships: []
      }
      app_links: {
        Row: {
          active: boolean
          created_at: string
          description: string
          id: string
          title: string
          url: string
          version: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string
          id?: string
          title: string
          url: string
          version?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string
          id?: string
          title?: string
          url?: string
          version?: string
        }
        Relationships: []
      }
      brand_settings: {
        Row: {
          address: string
          city: string
          cnpj: string
          company_email: string
          company_name: string
          courier_email: string
          courier_phone: string
          logo_path: string | null
          phone: string
          pix_key: string
          slogan: string
          updated_at: string
          user_id: string
          whatsapp_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          address?: string
          city?: string
          cnpj?: string
          company_email?: string
          company_name?: string
          courier_email?: string
          courier_phone?: string
          logo_path?: string | null
          phone?: string
          pix_key?: string
          slogan?: string
          updated_at?: string
          user_id?: string
          whatsapp_enabled?: boolean
        }
        Update: {
          address?: string
          city?: string
          cnpj?: string
          company_email?: string
          company_name?: string
          courier_email?: string
          courier_phone?: string
          logo_path?: string | null
          phone?: string
          pix_key?: string
          slogan?: string
          updated_at?: string
          user_id?: string
          whatsapp_enabled?: boolean
        }
        Relationships: []
      }
      cash_entries: {
        Row: {
          account_id: string | null
          amount: number
          category: string
          created_at: string
          description: string
          entry_date: string
          id: string
          invoice_id: string | null
          kind: string
          method: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          category?: string
          created_at?: string
          description?: string
          entry_date?: string
          id?: string
          invoice_id?: string | null
          kind: string
          method?: string
          user_id?: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          category?: string
          created_at?: string
          description?: string
          entry_date?: string
          id?: string
          invoice_id?: string | null
          kind?: string
          method?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_account_owner"
            columns: ["account_id", "user_id"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "cash_entries_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      central_api_calls: {
        Row: {
          created_at: string
          id: number
          key_id: string
          method: string
          path: string
          status: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          key_id: string
          method: string
          path: string
          status: number
        }
        Update: {
          created_at?: string
          id?: never
          key_id?: string
          method?: string
          path?: string
          status?: number
        }
        Relationships: [
          {
            foreignKeyName: "central_api_calls_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "central_api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      central_api_keys: {
        Row: {
          created_at: string
          id: string
          key_hash: string
          key_prefix: string
          label: string
          last_used_at: string | null
          revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key_hash: string
          key_prefix: string
          label: string
          last_used_at?: string | null
          revoked_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          label?: string
          last_used_at?: string | null
          revoked_at?: string | null
        }
        Relationships: []
      }
      central_items: {
        Row: {
          category: string
          checked_at: string
          city: string
          created_at: string
          created_by: string
          deadline: string | null
          external_id: string | null
          featured: boolean
          id: string
          published_at: string | null
          slug: string
          source_name: string
          source_published_on: string | null
          source_url: string
          state: string
          status: string
          summary: string
          title: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          category: string
          checked_at?: string
          city?: string
          created_at?: string
          created_by?: string
          deadline?: string | null
          external_id?: string | null
          featured?: boolean
          id?: string
          published_at?: string | null
          slug: string
          source_name: string
          source_published_on?: string | null
          source_url: string
          state?: string
          status?: string
          summary: string
          title: string
          updated_at?: string
          updated_by?: string
        }
        Update: {
          category?: string
          checked_at?: string
          city?: string
          created_at?: string
          created_by?: string
          deadline?: string | null
          external_id?: string | null
          featured?: boolean
          id?: string
          published_at?: string | null
          slug?: string
          source_name?: string
          source_published_on?: string | null
          source_url?: string
          state?: string
          status?: string
          summary?: string
          title?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: []
      }
      deliveries: {
        Row: {
          created_at: string
          delivery_date: string
          group_id: string | null
          id: string
          invoice_id: string | null
          order_number: number
          school_id: string | null
          school_name: string
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_date?: string
          group_id?: string | null
          id?: string
          invoice_id?: string | null
          order_number?: number
          school_id?: string | null
          school_name?: string
          total?: number
          user_id?: string
        }
        Update: {
          created_at?: string
          delivery_date?: string
          group_id?: string | null
          id?: string
          invoice_id?: string | null
          order_number?: number
          school_id?: string | null
          school_name?: string
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deliveries_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_items: {
        Row: {
          created_at: string
          delivery_id: string
          id: string
          invoice_id: string | null
          product_id: string | null
          product_name: string
          quantity: number
          subtotal: number
          unit: string
          unit_price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_id: string
          id?: string
          invoice_id?: string | null
          product_id?: string | null
          product_name?: string
          quantity?: number
          subtotal?: number
          unit?: string
          unit_price?: number
          user_id?: string
        }
        Update: {
          created_at?: string
          delivery_id?: string
          id?: string
          invoice_id?: string | null
          product_id?: string | null
          product_name?: string
          quantity?: number
          subtotal?: number
          unit?: string
          unit_price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_items_delivery_id_fkey"
            columns: ["delivery_id"]
            isOneToOne: false
            referencedRelation: "deliveries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      financial_accounts: {
        Row: {
          bank: string
          created_at: string
          id: string
          is_default: boolean
          kind: string
          name: string
          opening_balance: number
          opening_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bank?: string
          created_at?: string
          id?: string
          is_default?: boolean
          kind: string
          name: string
          opening_balance?: number
          opening_date?: string
          user_id?: string
        }
        Update: {
          bank?: string
          created_at?: string
          id?: string
          is_default?: boolean
          kind?: string
          name?: string
          opening_balance?: number
          opening_date?: string
          user_id?: string
        }
        Relationships: []
      }
      groups: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          created_at: string
          fiscal_note_number: string | null
          id: string
          invoice_number: number
          issue_date: string
          paid_at: string | null
          payment_method: string | null
          period_end: string | null
          period_start: string | null
          retention_amount: number
          retention_mode: string | null
          retention_value: number | null
          school_id: string | null
          school_name: string
          status: string
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fiscal_note_number?: string | null
          id?: string
          invoice_number?: number
          issue_date?: string
          paid_at?: string | null
          payment_method?: string | null
          period_end?: string | null
          period_start?: string | null
          retention_amount?: number
          retention_mode?: string | null
          retention_value?: number | null
          school_id?: string | null
          school_name?: string
          status?: string
          total?: number
          user_id?: string
        }
        Update: {
          created_at?: string
          fiscal_note_number?: string | null
          id?: string
          invoice_number?: number
          issue_date?: string
          paid_at?: string | null
          payment_method?: string | null
          period_end?: string | null
          period_start?: string | null
          retention_amount?: number
          retention_mode?: string | null
          retention_value?: number | null
          school_id?: string | null
          school_name?: string
          status?: string
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          category_id: string | null
          cost_price: number
          created_at: string
          group_id: string | null
          id: string
          name: string
          sale_price: number
          stock: number
          unit: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          cost_price?: number
          created_at?: string
          group_id?: string | null
          id?: string
          name: string
          sale_price?: number
          stock?: number
          unit?: string
          user_id?: string
        }
        Update: {
          category_id?: string | null
          cost_price?: number
          created_at?: string
          group_id?: string | null
          id?: string
          name?: string
          sale_price?: number
          stock?: number
          unit?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_tenant_fkey"
            columns: ["user_id", "category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["user_id", "id"]
          },
          {
            foreignKeyName: "products_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          company: string
          created_at: string
          email: string
          expires_at: string | null
          full_name: string
          id: string
          monthly_fee: number
          phone: string
          status: Database["public"]["Enums"]["access_status"]
        }
        ComputedFields: never
        Insert: {
          company?: string
          created_at?: string
          email?: string
          expires_at?: string | null
          full_name?: string
          id: string
          monthly_fee?: number
          phone?: string
          status?: Database["public"]["Enums"]["access_status"]
        }
        Update: {
          company?: string
          created_at?: string
          email?: string
          expires_at?: string | null
          full_name?: string
          id?: string
          monthly_fee?: number
          phone?: string
          status?: Database["public"]["Enums"]["access_status"]
        }
        Relationships: []
      }
      school_accounts: {
        Row: {
          created_at: string
          email: string
          owner_id: string
          school_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          owner_id: string
          school_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          owner_id?: string
          school_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_accounts_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: true
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      school_products: {
        Row: {
          contracted_qty: number
          created_at: string
          id: string
          price: number
          product_id: string
          school_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contracted_qty?: number
          created_at?: string
          id?: string
          price?: number
          product_id: string
          school_id: string
          user_id?: string
        }
        Update: {
          contracted_qty?: number
          created_at?: string
          id?: string
          price?: number
          product_id?: string
          school_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_products_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          address: string
          city: string
          cnpj: string
          created_at: string
          group_id: string | null
          id: string
          name: string
          user_id: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          city?: string
          cnpj?: string
          created_at?: string
          group_id?: string | null
          id?: string
          name: string
          user_id?: string
          whatsapp?: string
        }
        Update: {
          address?: string
          city?: string
          cnpj?: string
          created_at?: string
          group_id?: string | null
          id?: string
          name?: string
          user_id?: string
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "schools_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          created_by_name: string
          description: string
          id: string
          kind: string
          product_id: string | null
          product_name: string
          quantity: number
          unit: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          created_by_name?: string
          description?: string
          id?: string
          kind: string
          product_id?: string | null
          product_name?: string
          quantity: number
          unit?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          created_by_name?: string
          description?: string
          id?: string
          kind?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          unit?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_payments: {
        Row: {
          amount: number
          created_at: string
          customer_id: string
          id: string
          new_expires_at: string
          paid_at: string
          previous_expires_at: string | null
          ref_month: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          customer_id: string
          id?: string
          new_expires_at: string
          paid_at?: string
          previous_expires_at?: string | null
          ref_month?: string
        }
        Update: {
          amount?: number
          created_at?: string
          customer_id?: string
          id?: string
          new_expires_at?: string
          paid_at?: string
          previous_expires_at?: string | null
          ref_month?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          member_id: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          member_id: string
          owner_id: string
        }
        Update: {
          created_at?: string
          member_id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_members_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tutorial_videos: {
        Row: {
          active: boolean
          category: string
          created_at: string
          description: string
          duration: string
          id: string
          orientation: string
          sort_order: number
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string
          duration?: string
          id?: string
          orientation?: string
          sort_order?: number
          title: string
          url: string
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string
          duration?: string
          id?: string
          orientation?: string
          sort_order?: number
          title?: string
          url?: string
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
      [_ in never]: never
    }
    Functions: {
      account_balances: {
        Args: { _until: string }
        Returns: {
          balance: number
          id: string
        }[]
      }
      account_month_totals: {
        Args: { _account_id: string; _end: string; _start: string }
        Returns: {
          entradas: number
          saidas: number
          transfer_in: number
          transfer_out: number
        }[]
      }
      account_statement: {
        Args: {
          _account_id: string
          _end: string
          _offset?: number
          _start: string
        }
        Returns: {
          amount: number
          description: string
          entry_date: string
          id: string
          kind: string
          transfer: boolean
        }[]
      }
      create_invoice: {
        Args: {
          _delivery_ids: string[]
          _end: string
          _school_id: string
          _start: string
        }
        Returns: string
      }
      create_invoice_items: {
        Args: {
          _end: string
          _item_ids: string[]
          _school_id: string
          _start: string
        }
        Returns: string
      }
      delete_cash_entry: { Args: { _entry_id: string }; Returns: undefined }
      edit_delivery: {
        Args: { _delivery_id: string; _expected: Json; _items: Json }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      move_stock: {
        Args: {
          _description: string
          _kind: string
          _product_id: string
          _quantity: number
        }
        Returns: undefined
      }
      pay_invoice: {
        Args: { _invoice_id: string; _method: string; _paid_at: string }
        Returns: undefined
      }
      pay_invoice_in_account: {
        Args: {
          _account_id: string
          _fiscal_note_number: string
          _invoice_id: string
          _method: string
          _paid_at: string
        }
        Returns: undefined
      }
      pay_invoice_with_note: {
        Args: {
          _fiscal_note_number: string
          _invoice_id: string
          _method: string
          _paid_at: string
        }
        Returns: undefined
      }
      pay_invoice_with_retention: {
        Args: {
          _account_id: string
          _fiscal_note_number: string
          _invoice_id: string
          _method: string
          _paid_at: string
          _retention_mode: string
          _retention_value: number
        }
        Returns: undefined
      }
      register_subscription_payment: {
        Args: {
          _amount: number
          _customer_id: string
          _new_expires: string
          _paid_at: string
          _ref_month: string
        }
        Returns: string
      }
      remove_invoice_items: {
        Args: { _invoice_id: string; _item_ids: string[] }
        Returns: undefined
      }
      save_financial_account: {
        Args: {
          _bank: string
          _id: string
          _is_default: boolean
          _kind: string
          _name: string
          _opening_balance: number
          _opening_date: string
        }
        Returns: string
      }
      tenant_access: {
        Args: Record<PropertyKey, never>
        Returns: {
          expires_at: string
          is_member: boolean
          owner_name: string
          status: Database["public"]["Enums"]["access_status"]
        }[]
      }
      tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      unpay_invoice: { Args: { _invoice_id: string }; Returns: undefined }
    }
    Enums: {
      access_status: "pending" | "approved" | "blocked"
      app_role: "master" | "user"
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
      access_status: ["pending", "approved", "blocked"],
      app_role: ["master", "user"],
    },
  },
} as const
