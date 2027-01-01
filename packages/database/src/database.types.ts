
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {

  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "announcements": {
                  Row: {
                    "body": string,"club_id": string | null,"created_at": string,"created_by": string | null,"id": string,"pinned": boolean,"published_at": string | null,"status": Database["public"]['Enums']["content_status"],"title": string,"updated_at": string,"visibility": Database["public"]['Enums']["content_visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"club_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"pinned"?: boolean,"published_at"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"title": string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["content_visibility"]
                  }
                  Update: {
                    "body"?: string,"club_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"pinned"?: boolean,"published_at"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"title"?: string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["content_visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "announcements_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    }
                  ]
                },"club_memberships": {
                  Row: {
                    "club_id": string,"created_at": string,"id": string,"role": Database["public"]['Enums']["club_role"],"status": Database["public"]['Enums']["club_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "club_id": string,"created_at"?: string,"id"?: string,"role"?: Database["public"]['Enums']["club_role"],"status"?: Database["public"]['Enums']["club_status"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "club_id"?: string,"created_at"?: string,"id"?: string,"role"?: Database["public"]['Enums']["club_role"],"status"?: Database["public"]['Enums']["club_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "club_memberships_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    }
                  ]
                },"clubs": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string,"email": string | null,"id": string,"logo_url": string | null,"name": string,"parent_club_id": string | null,"slug": string,"status": Database["public"]['Enums']["club_status"],"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string,"email"?: string | null,"id"?: string,"logo_url"?: string | null,"name": string,"parent_club_id"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["club_status"],"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string,"email"?: string | null,"id"?: string,"logo_url"?: string | null,"name"?: string,"parent_club_id"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["club_status"],"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "clubs_parent_club_id_fkey"
      columns: ["parent_club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "club_id": string | null,"created_at": string,"created_by": string | null,"description": string,"ends_at": string | null,"id": string,"location": string | null,"published_at": string | null,"slug": string,"starts_at": string,"status": Database["public"]['Enums']["content_status"],"title": string,"updated_at": string,"visibility": Database["public"]['Enums']["content_visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "club_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description": string,"ends_at"?: string | null,"id"?: string,"location"?: string | null,"published_at"?: string | null,"slug": string,"starts_at": string,"status"?: Database["public"]['Enums']["content_status"],"title": string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["content_visibility"]
                  }
                  Update: {
                    "club_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string,"ends_at"?: string | null,"id"?: string,"location"?: string | null,"published_at"?: string | null,"slug"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["content_status"],"title"?: string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["content_visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    }
                  ]
                },"media_assets": {
                  Row: {
                    "alt_text": string,"bucket": string,"club_id": string | null,"created_at": string,"id": string,"mime_type": string,"path": string,"size_bytes": number,"title": string,"uploaded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string,"bucket"?: string,"club_id"?: string | null,"created_at"?: string,"id"?: string,"mime_type": string,"path": string,"size_bytes": number,"title": string,"uploaded_by"?: string | null
                  }
                  Update: {
                    "alt_text"?: string,"bucket"?: string,"club_id"?: string | null,"created_at"?: string,"id"?: string,"mime_type"?: string,"path"?: string,"size_bytes"?: number,"title"?: string,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "media_assets_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    }
                  ]
                },"member_profiles": {
                  Row: {
                    "approved_at": string | null,"approved_by": string | null,"created_at": string,"display_name": string,"email": string,"id": string,"rejected_at": string | null,"rejected_by": string | null,"role": Database["public"]['Enums']["membership_role"],"status": Database["public"]['Enums']["membership_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"approved_by"?: string | null,"created_at"?: string,"display_name": string,"email": string,"id": string,"rejected_at"?: string | null,"rejected_by"?: string | null,"role"?: Database["public"]['Enums']["membership_role"],"status"?: Database["public"]['Enums']["membership_status"],"updated_at"?: string
                  }
                  Update: {
                    "approved_at"?: string | null,"approved_by"?: string | null,"created_at"?: string,"display_name"?: string,"email"?: string,"id"?: string,"rejected_at"?: string | null,"rejected_by"?: string | null,"role"?: Database["public"]['Enums']["membership_role"],"status"?: Database["public"]['Enums']["membership_status"],"updated_at"?: string
                  }
                  Relationships: [

                  ]
                },"membership_audit_events": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"details": NonNullable<Json>,"id": string,"invitation_id": string | null,"target_user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: string,"invitation_id"?: string | null,"target_user_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: string,"invitation_id"?: string | null,"target_user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "membership_audit_events_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "membership_invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"membership_decisions": {
                  Row: {
                    "created_at": string,"decided_by": string | null,"decision": Database["public"]['Enums']["membership_decision"],"id": string,"member_id": string,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decided_by"?: string | null,"decision": Database["public"]['Enums']["membership_decision"],"id"?: string,"member_id": string,"reason"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"decided_by"?: string | null,"decision"?: Database["public"]['Enums']["membership_decision"],"id"?: string,"member_id"?: string,"reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "membership_decisions_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "member_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"membership_invitations": {
                  Row: {
                    "accepted_at": string | null,"accepted_by": string | null,"created_at": string,"created_by": string,"delivered_at": string | null,"delivery_status": string,"email": string,"expires_at": string,"id": string,"revoked_at": string | null,"status": Database["public"]['Enums']["invitation_status"],"token_hash": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"created_at"?: string,"created_by": string,"delivered_at"?: string | null,"delivery_status"?: string,"email": string,"expires_at": string,"id"?: string,"revoked_at"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"],"token_hash": string,"updated_at"?: string
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"created_at"?: string,"created_by"?: string,"delivered_at"?: string | null,"delivery_status"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"revoked_at"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"],"token_hash"?: string,"updated_at"?: string
                  }
                  Relationships: [

                  ]
                },"news_articles": {
                  Row: {
                    "author_id": string | null,"body": string,"category": string,"club_id": string | null,"cover_image_url": string | null,"created_at": string,"id": string,"published_at": string | null,"slug": string,"status": Database["public"]['Enums']["content_status"],"summary": string,"title": string,"updated_at": string,"visibility": Database["public"]['Enums']["content_visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body"?: string,"category"?: string,"club_id"?: string | null,"cover_image_url"?: string | null,"created_at"?: string,"id"?: string,"published_at"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["content_status"],"summary": string,"title": string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["content_visibility"]
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"category"?: string,"club_id"?: string | null,"cover_image_url"?: string | null,"created_at"?: string,"id"?: string,"published_at"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["content_status"],"summary"?: string,"title"?: string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["content_visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "news_articles_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_bootstrap": {
                  Row: {
                    "initialized_at": string,"singleton": boolean,"super_admin_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "initialized_at"?: string,"singleton"?: boolean,"super_admin_id": string,"updated_at"?: string
                  }
                  Update: {
                    "initialized_at"?: string,"singleton"?: boolean,"super_admin_id"?: string,"updated_at"?: string
                  }
                  Relationships: [

                  ]
                },"projects": {
                  Row: {
                    "body": string,"category": string,"club_id": string | null,"created_at": string,"created_by": string | null,"featured": boolean,"id": string,"image_url": string | null,"location": string | null,"project_date": string | null,"published_at": string | null,"slug": string,"status": Database["public"]['Enums']["content_status"],"summary": string,"title": string,"updated_at": string,"visibility": Database["public"]['Enums']["content_visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"category"?: string,"club_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"featured"?: boolean,"id"?: string,"image_url"?: string | null,"location"?: string | null,"project_date"?: string | null,"published_at"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["content_status"],"summary": string,"title": string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["content_visibility"]
                  }
                  Update: {
                    "body"?: string,"category"?: string,"club_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"featured"?: boolean,"id"?: string,"image_url"?: string | null,"location"?: string | null,"project_date"?: string | null,"published_at"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["content_status"],"summary"?: string,"title"?: string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["content_visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "projects_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_membership_invitation":
{ Args: { "p_display_name": string,"p_token_hash": string }; Returns: Database["public"]['Enums']["membership_status"]
                           },
"bootstrap_super_admin":
{ Args: { "p_email": string,"p_user_id": string }; Returns: string
                           },
"create_club":
{ Args: { "p_description"?: string,"p_email"?: string,"p_name": string,"p_parent_club_id"?: string,"p_slug": string,"p_website"?: string }; Returns: string
                           },
"create_club_membership":
{ Args: { "p_club_id": string,"p_role": Database["public"]['Enums']["club_role"],"p_status": Database["public"]['Enums']["club_status"],"p_user_id": string }; Returns: string
                           },
"create_membership_invitation":
{ Args: { "p_email": string,"p_expires_at": string,"p_token_hash": string }; Returns: string
                           },
"decide_membership":
{ Args: { "p_decision": Database["public"]['Enums']["membership_decision"],"p_member_id": string,"p_reason"?: string }; Returns: Database["public"]['Enums']["membership_status"]
                           },
"find_auth_user_id":
{ Args: { "p_email": string }; Returns: string
                           },
"grant_admin_role":
{ Args: { "p_member_id": string }; Returns: undefined
                           },
"list_member_directory":
{ Args: Record<PropertyKey, never>; Returns: {
              "approved_at": string,"display_name": string,"role": Database["public"]['Enums']["membership_role"]
            }[]
                           },
"reissue_membership_invitation":
{ Args: { "p_expires_at": string,"p_invitation_id": string,"p_token_hash": string }; Returns: string
                           },
"revoke_admin_role":
{ Args: { "p_member_id": string }; Returns: undefined
                           },
"revoke_membership_invitation":
{ Args: { "p_invitation_id": string }; Returns: undefined
                           },
"set_invitation_delivery_status":
{ Args: { "p_invitation_id": string,"p_sent": boolean }; Returns: undefined
                           },
"transfer_super_admin":
{ Args: { "p_new_super_admin_id": string }; Returns: undefined
                           },
"validate_membership_invitation":
{ Args: { "p_token_hash": string }; Returns: string
                           }
          }
          Enums: {
            "club_role": "member"|"admin","club_status": "active"|"inactive","content_status": "draft"|"published"|"archived","content_visibility": "public"|"members","invitation_status": "pending"|"accepted"|"expired"|"revoked","membership_decision": "approved"|"rejected"|"revoked","membership_role": "member"|"admin"|"super_admin","membership_status": "pending"|"active"|"rejected"|"revoked"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {

          }
        },"public": {
          Enums: {
            "club_role": ["member", "admin"],"club_status": ["active", "inactive"],"content_status": ["draft", "published", "archived"],"content_visibility": ["public", "members"],"invitation_status": ["pending", "accepted", "expired", "revoked"],"membership_decision": ["approved", "rejected", "revoked"],"membership_role": ["member", "admin", "super_admin"],"membership_status": ["pending", "active", "rejected", "revoked"]
          }
        }
} as const
