import { SupabaseService } from '@backend/supabase/supabase.service';
import { Injectable } from '@nestjs/common';
import { CreateOfficeLocationDto } from './dto/office-location.dto';

export interface OfficeLocation {
  id: string;
  workspace_id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  created_at: string;
}

/**
 * Haversine distance between two GPS coordinates in meters.
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000; // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

@Injectable()
export class OfficeLocationsService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async getLocations(workspaceId: string): Promise<OfficeLocation[]> {
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('office_locations')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: true });

    if (error) throw new Error(`Failed to fetch office locations: ${error.message}`);
    return data || [];
  }

  async createLocation(workspaceId: string, dto: CreateOfficeLocationDto): Promise<OfficeLocation> {
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('office_locations')
      .insert({
        workspace_id: workspaceId,
        name: dto.name,
        latitude: dto.latitude,
        longitude: dto.longitude,
        radius_meters: dto.radiusMeters ?? 50,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create office location: ${error.message}`);
    return data;
  }

  async deleteLocation(workspaceId: string, locationId: string): Promise<void> {
    const client = this.supabaseService.getServiceRoleClient();
    const { error } = await client
      .from('office_locations')
      .delete()
      .eq('id', locationId)
      .eq('workspace_id', workspaceId);

    if (error) throw new Error(`Failed to delete office location: ${error.message}`);
  }

  /**
   * Check if GPS coordinates are within range of any office location.
   * Returns the matched location name, or null if none match.
   */
  async verifyLocation(
    workspaceId: string,
    lat: number,
    lng: number
  ): Promise<{ matched: boolean; locationName: string | null; distanceMeters: number | null }> {
    const locations = await this.getLocations(workspaceId);

    if (locations.length === 0) {
      // No locations configured — allow clock-in without restriction
      return { matched: true, locationName: null, distanceMeters: null };
    }

    let closestDistance = Infinity;
    let closestName = '';

    for (const loc of locations) {
      const distance = haversineDistance(lat, lng, loc.latitude, loc.longitude);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestName = loc.name;
      }
      if (distance <= loc.radius_meters) {
        return { matched: true, locationName: loc.name, distanceMeters: Math.round(distance) };
      }
    }

    return { matched: false, locationName: closestName, distanceMeters: Math.round(closestDistance) };
  }
}
