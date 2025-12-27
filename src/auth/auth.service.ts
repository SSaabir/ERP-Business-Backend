import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class AuthService {
  private supabase: SupabaseClient;

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {
    const supabaseUrl = process.env.SUPABASE_URL || '';
    const supabaseKey = process.env.SUPABASE_ANON_KEY || '';
    this.supabase = createClient(supabaseUrl, supabaseKey);
  }

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { tenant: true },
    });

    if (user && (await bcrypt.compare(password, user.password))) {
      const { password: _, ...result } = user;
      return result;
    }
    return null;
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { 
      email: user.email, 
      sub: user.id, 
      role: user.role,
      tenantId: user.tenantId,
      enabledModules: user.tenant?.enabledModules || []
    };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        tenantId: user.tenantId,
        enabledModules: user.tenant?.enabledModules || [],
      },
    };
  }

  async register(createUserDto: CreateUserDto) {
    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
    
    // Create a default tenant for the user with all modules enabled
    const tenant = await this.prisma.tenant.create({
      data: {
        name: `${createUserDto.firstName}'s Organization`,
        enabledModules: ['crm', 'customers', 'ecommerce', 'finance', 'hrm', 'invoices', 'manufacturing', 'marketing', 'pos', 'procurement', 'products', 'psa', 'sales', 'users', 'warehouse', 'wfm'],
      },
    });

    const user = await this.prisma.user.create({
      data: {
        email: createUserDto.email,
        password: hashedPassword,
        firstName: createUserDto.firstName,
        lastName: createUserDto.lastName,
        role: createUserDto.role || 'employee',
        tenantId: tenant.id,
      },
    });

    // Optionally sync with Supabase
    if (process.env.SUPABASE_URL) {
      try {
        await this.supabase.auth.admin.createUser({
          email: user.email,
          password: createUserDto.password,
          email_confirm: true,
        });
      } catch (error) {
        console.error('Supabase sync error:', error);
      }
    }

    const { password: _, ...result } = user;
    return result;
  }

  async validateSupabaseToken(token: string) {
    try {
      const { data, error } = await this.supabase.auth.getUser(token);
      if (error || !data.user) {
        throw new UnauthorizedException('Invalid token');
      }
      return data.user;
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }
}

