import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Table, Badge } from 'react-bootstrap';
import { kpiService } from '../services/api';
import { LuChartColumn, LuUser, LuCrown, LuTrophy, LuMedal, LuAward } from 'react-icons/lu';

function Dashboard({ user }) {
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [isMyGroup, setIsMyGroup] = useState(false);
  const [ranking, setRanking] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Добавляем состояние-триггер для принудительного обновления
  const [refreshKey, setRefreshKey] = useState(0);

  // Функция загрузки рейтинга для обычных пользователей
  const loadRankingForUser = async () => {
    try {
      setLoading(true);
      setRanking([]); // Очищаем старые данные
      
      const currentToday = new Date().toISOString().split('T')[0];
      // Уникальный timestamp гарантирует свежий запрос
      const data = await kpiService.getRanking(`${currentToday}&t=${Date.now()}`);
      
      setRanking(data);
      
      const position = data.findIndex(r => r.id === user.id);
      if (position > 0) {
        const prevUser = data[position - 1];
        const currentUser = data[position];
        const scoreDiff = prevUser.total_score - currentUser.total_score;
        setRecommendations([
          `Вам нужно набрать еще ${scoreDiff.toFixed(2)} очков, чтобы догнать ${prevUser.username}`
        ]);
      } else {
        setRecommendations([]);
      }
    } catch (error) {
      console.error('Error loading ranking:', error);
    } finally {
      setLoading(false);
    }
  };

  // Загрузка при монтировании или смене роли/ключа обновления
  useEffect(() => {
    if (user.role === 'superadmin') {
      (async () => {
        try {
          const data = await kpiService.getGroupsRanking();
          setGroups(data);
          if (data.length > 0) {
            const first = data[0];
            setSelectedGroupId(first.id);
            setIsMyGroup(first.is_my || false);
          }
        } catch (error) {
          console.error('Error loading groups:', error);
        }
      })();
    } else {
      loadRankingForUser();
    }
  }, [user.role, user.id, refreshKey]); // <-- ВАЖНО: добавили refreshKey в зависимости

  // Загрузка рейтинга группы для суперадмина
  useEffect(() => {
    if (user.role === 'superadmin' && selectedGroupId !== null) {
      setLoading(true);
      (async () => {
        try {
          const currentToday = new Date().toISOString().split('T')[0];
          const data = await kpiService.getRankingByGroup(
            `${currentToday}&t=${Date.now()}`, 
            selectedGroupId, 
            isMyGroup
          );
          setRanking(data);
          
          const position = data.findIndex(r => r.id === user.id);
          if (position > 0) {
            const prevUser = data[position - 1];
            const currentUser = data[position];
            const scoreDiff = prevUser.total_score - currentUser.total_score;
            setRecommendations([
              `Вам нужно набрать еще ${scoreDiff.toFixed(2)} очков, чтобы догнать ${prevUser.username}`
            ]);
          } else {
            setRecommendations([]);
          }
        } catch (error) {
          console.error('Error loading ranking by group:', error);
          setRanking([]);
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [selectedGroupId, isMyGroup, user.role, user.id, refreshKey]); // <-- И здесь тоже

  const handleSelectGroup = (group) => {
    setSelectedGroupId(group.id);
    setIsMyGroup(group.is_my || false);
  };

  const getRoleBadge = (role) => {
    const roleConfig = {
      superadmin: { label: 'СА', color: '#FFD700', icon: <LuCrown /> },
      admin: { label: 'АДМ', color: '#9C27B0', icon: <LuMedal /> },
      manager: { label: 'МЕН', color: '#2196F3', icon: <LuAward /> },
      user: { label: 'ПОЛ', color: '#4CAF50', icon: <LuUser /> }
    };
    const config = roleConfig[role] || roleConfig.user;
    return (
      <Badge className="ms-2 role-badge" style={{
        background: config.color, fontSize: '0.7rem', padding: '4px 8px',
        borderRadius: '8px', display: 'inline-flex', alignItems: 'center', gap: '4px'
      }}>
        <span style={{ fontSize: '0.75rem' }}>{config.icon}</span>
        {config.label}
      </Badge>
    );
  };

  const getPlaceIcon = (idx) => {
    if (idx === 0) return <LuTrophy style={{ color: '#FFD700' }} />;
    if (idx === 1) return <LuMedal style={{ color: '#C0C0C0' }} />;
    if (idx === 2) return <LuAward style={{ color: '#CD7F32' }} />;
    return null;
  };

  return (
    <Container className="fade-in">
      {user.role === 'superadmin' && groups.length > 0 && (
        <div className="glass-card mb-4" style={{ padding: '16px' }}>
          <div className="d-flex flex-wrap gap-2">
            {groups.map(group => {
              const isActive = (group.is_my && isMyGroup) || (!group.is_my && selectedGroupId === group.id);
              return (
                <button key={group.id} onClick={() => handleSelectGroup(group)} style={{
                  background: isActive ? 'linear-gradient(135deg, var(--blue), var(--violet))' : 'rgba(37, 99, 235, 0.08)',
                  color: isActive ? '#fff' : 'var(--blue)', border: 'none', borderRadius: '12px',
                  padding: '10px 16px', fontWeight: 700, fontSize: '0.85rem',
                  textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '8px', transition: 'transform 0.2s'
                }}>
                  {group.is_my ? <LuCrown /> : <LuChartColumn />}
                  {group.name}
                  <Badge bg={isActive ? 'light' : 'secondary'} style={{ fontSize: '0.7rem' }}>
                    {group.user_count || 0}
                  </Badge>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="glass-card glass-card-green mb-4" style={{ padding: '16px 20px' }}>
          <div style={{ fontWeight: 700, textTransform: 'uppercase', fontSize: '0.85rem', letterSpacing: '0.05em', marginBottom: '8px' }}>
            💡 РЕКОМЕНДАЦИИ
          </div>
          {recommendations.map((rec, idx) => (
            <div key={idx} style={{ fontSize: '0.95rem' }}>• {rec}</div>
          ))}
        </div>
      )}

      <Row>
        <Col md={12}>
          <div className="glass-card" style={{ padding: '24px' }}>
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border" role="status">
                  <span className="visually-hidden">Загрузка...</span>
                </div>
              </div>
            ) : ranking.length === 0 ? (
              <div className="text-center py-5">
                <p style={{ color: 'var(--muted)', fontSize: '1.1rem' }}>
                  {user.role === 'superadmin' ? 'В этой группе пока нет пользователей' : 'Рейтинг пока пуст'}
                </p>
              </div>
            ) : (
              // Добавили key={refreshKey} для принудительной перерисовки таблицы
              <Table responsive hover className="mb-0 ranking-table" key={refreshKey}>
                <thead>
                  <tr>
                    <th className="ranking-th">МЕСТО</th>
                    <th className="ranking-th">ПОЛЬЗОВАТЕЛЬ</th>
                    <th className="ranking-th">ОЧКИ</th>
                  </tr>
                </thead>
                <tbody>
                  {ranking.map((item, idx) => (
                    <tr key={item.id} style={{
                      background: item.id === user.id ? 'rgba(37, 99, 235, 0.08)' : 'transparent'
                    }}>
                      <td className="ranking-td">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {getPlaceIcon(idx)}
                          <Badge style={{
                            background: idx === 0 ? 'linear-gradient(135deg, #FFD700, #FFA500)' :
                              idx === 1 ? 'linear-gradient(135deg, #C0C0C0, #808080)' :
                                idx === 2 ? 'linear-gradient(135deg, #CD7F32, #8B4513)' :
                                  'linear-gradient(135deg, var(--blue), var(--violet))',
                            padding: '6px 12px', borderRadius: '10px', fontWeight: 700
                          }}>
                            {idx + 1}
                          </Badge>
                        </div>
                      </td>
                      <td className="ranking-td ranking-user-cell">
                        <div className="ranking-user-info">
                          <span className="ranking-username">{item.username}</span>
                          {item.id === user.id && (
                            <Badge bg="primary" className="ms-2 ranking-you-badge">ВЫ</Badge>
                          )}
                          {getRoleBadge(item.role)}
                        </div>
                      </td>
                      <td className="ranking-td ranking-score-cell">
                        {item.total_score?.toFixed(2) || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </div>
        </Col>
      </Row>
    </Container>
  );
}

export default Dashboard;