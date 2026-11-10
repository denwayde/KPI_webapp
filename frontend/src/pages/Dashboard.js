import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Table, Badge, Nav } from 'react-bootstrap';
import { kpiService } from '../services/api';

function Dashboard({ user }) {
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [isMyGroup, setIsMyGroup] = useState(false);
  const [ranking, setRanking] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const today = new Date().toISOString().split('T')[0];

  // 1. Загружаем список групп ОДИН раз при монтировании
  useEffect(() => {
    if (user.role === 'superadmin') {
      (async () => {
        try {
          const data = await kpiService.getGroupsRanking();
          console.log('📋 Группы загружены:', data);
          setGroups(data);
          
          // По умолчанию выбираем первую группу
          if (data.length > 0) {
            const first = data[0];
            setSelectedGroupId(first.id);
            setIsMyGroup(first.is_my || false);
          }
        } catch (error) {
          console.error('❌ Error loading groups:', error);
        }
      })();
    } else {
      // Для обычных пользователей загружаем рейтинг сразу
      loadRankingForUser();
    }
  }, [user.role, user.id]);

  // 2. Загружаем рейтинг КАЖДЫЙ РАЗ когда меняется выбранная группа
  useEffect(() => {
    if (user.role === 'superadmin' && selectedGroupId !== null) {
      console.log('🔄 Загружаем рейтинг для группы:', {
        groupId: selectedGroupId,
        isMyGroup,
        date: today
      });
      
      (async () => {
        setLoading(true);
        try {
          const data = await kpiService.getRankingByGroup(today, selectedGroupId, isMyGroup);
          console.log('✅ Рейтинг получен:', data);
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
          console.error('❌ Error loading ranking:', error);
          setRanking([]);
        } finally {
          setLoading(false);
        }
      })();
    }
  }, [selectedGroupId, isMyGroup, user.role, user.id]);

  // Загрузка рейтинга для обычного пользователя (не суперадмина)
  const loadRankingForUser = async () => {
    try {
      const data = await kpiService.getRanking(today);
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
      console.error('❌ Error loading ranking:', error);
    }
  };

  const handleSelectGroup = (group) => {
    console.log('👆 Клик по группе:', group);
    setSelectedGroupId(group.id);
    setIsMyGroup(group.is_my || false);
  };

  const getRoleBadge = (role) => {
    const roleConfig = {
      superadmin: { label: 'СА', color: '#FFD700' },
      admin: { label: 'АДМ', color: '#9C27B0' },
      manager: { label: 'МЕН', color: '#2196F3' },
      user: { label: 'ПОЛ', color: '#4CAF50' }
    };
    const config = roleConfig[role] || roleConfig.user;
    return (
      <Badge 
        className="ms-2 role-badge"
        style={{ 
          background: config.color,
          fontSize: '0.7rem',
          padding: '4px 8px',
          borderRadius: '8px'
        }}
      >
        {config.label}
      </Badge>
    );
  };

  return (
    <Container className="fade-in">
      <h2 className="page-title">📊 Рейтинг пользователей</h2>
      
      {user.role === 'superadmin' && groups.length > 0 && (
        <div className="glass-card mb-4" style={{ padding: '16px' }}>
          <Nav variant="pills" className="flex-wrap gap-2">
            {groups.map(group => {
              const isActive = (group.is_my && isMyGroup) || (!group.is_my && selectedGroupId === group.id);
              return (
                <Nav.Item key={group.id}>
                  <Nav.Link
                    active={isActive}
                    onClick={() => handleSelectGroup(group)}
                    style={{
                      background: isActive
                        ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                        : 'rgba(102, 126, 234, 0.1)',
                      color: isActive ? 'white' : '#667eea',
                      borderRadius: '12px',
                      padding: '8px 16px',
                      fontWeight: '500',
                      fontSize: '0.9rem',
                      cursor: 'pointer',
                      border: 'none'
                    }}
                  >
                    {group.name}
                    <Badge 
                      bg="secondary" 
                      className="ms-2"
                      style={{ fontSize: '0.7rem' }}
                    >
                      {group.user_count || 0}
                    </Badge>
                  </Nav.Link>
                </Nav.Item>
              );
            })}
          </Nav>
        </div>
      )}
      
      {recommendations.length > 0 && (
        <div className="alert-custom alert-info mb-4">
          <h5 style={{ fontWeight: '600', marginBottom: '12px' }}>💡 Рекомендации:</h5>
          {recommendations.map((rec, idx) => (
            <div key={idx} style={{ fontSize: '1rem' }}>• {rec}</div>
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
                <p style={{ color: '#666', fontSize: '1.1rem' }}>
                  {user.role === 'superadmin' ? 'В этой группе пока нет пользователей' : 'Рейтинг пока пуст'}
                </p>
              </div>
            ) : (
              <Table responsive hover className="mb-0 ranking-table">
                <thead>
                  <tr>
                    <th className="ranking-th">Место</th>
                    <th className="ranking-th">Пользователь</th>
                    <th className="ranking-th">Очки</th>
                  </tr>
                </thead>
                <tbody>
                  {ranking.map((item, idx) => (
                    <tr 
                      key={item.id} 
                      style={{ 
                        background: item.id === user.id ? 'rgba(102, 126, 234, 0.1)' : 'transparent'
                      }}
                    >
                      <td className="ranking-td">
                        <Badge 
                          style={{ 
                            background: idx === 0 ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)' :
                                       idx === 1 ? 'linear-gradient(135deg, #C0C0C0 0%, #808080 100%)' :
                                       idx === 2 ? 'linear-gradient(135deg, #CD7F32 0%, #8B4513 100%)' :
                                       'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                          }}
                        >
                          {idx + 1}
                        </Badge>
                      </td>
                      <td className="ranking-td ranking-user-cell">
                        <div className="ranking-user-info">
                          <span className="ranking-username">{item.username}</span>
                          {item.id === user.id && (
                            <Badge bg="primary" className="ms-2 ranking-you-badge">Вы</Badge>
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